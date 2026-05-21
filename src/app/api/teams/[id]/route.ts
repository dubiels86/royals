import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

function hashCode(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  return hash
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Get team
    const { data: team, error: teamError } = await supabase
      .from('teams')
      .select('id, name, nickname, logo, color, stadium, league_id')
      .eq('id', id)
      .single()

    if (teamError || !team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Get standings for this team
    const { data: standing } = await supabase
      .from('standings')
      .select('wins, losses, ties, runs_for, runs_against, streak, last10')
      .eq('team_id', id)
      .single()

    const won = standing?.wins || 0
    const lost = standing?.losses || 0
    const ties = standing?.ties || 0
    const played = won + lost + ties
    const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0
    const runsFor = standing?.runs_for || 0
    const runsAgainst = standing?.runs_against || 0

    // Get team stats
    const { data: teamStats } = await supabase
      .from('team_stats')
      .select('*')
      .eq('team_id', id)
      .single()

    // Get players
    const { data: players } = await supabase
      .from('players')
      .select('id, first_name, last_name, nickname, number, position, bat_hand, throw_hand, photo, team_id')
      .eq('team_id', id)
      .order('position', { ascending: true })

    // Get recent games (home and away)
    const { data: homeGames } = await supabase
      .from('games')
      .select('id, date_time, status, home_score, away_score, home_hits, away_hits, home_team_id, away_team_id')
      .eq('home_team_id', id)
      .eq('status', 'finished')
      .order('date_time', { ascending: false })
      .limit(5)

    const { data: awayGames } = await supabase
      .from('games')
      .select('id, date_time, status, home_score, away_score, home_hits, away_hits, home_team_id, away_team_id')
      .eq('away_team_id', id)
      .eq('status', 'finished')
      .order('date_time', { ascending: false })
      .limit(5)

    // Get opponent team info
    const allGames = [...(homeGames || []), ...(awayGames || [])]
      .sort((a: any, b: any) => new Date(b.date_time).getTime() - new Date(a.date_time).getTime())
      .slice(0, 5)

    const opponentIds = allGames.map((g: any) => g.home_team_id === id ? g.away_team_id : g.home_team_id)
    const { data: opponentTeams } = await supabase
      .from('teams')
      .select('id, name, nickname, color')
      .in('id', opponentIds)

    const opponentMap = new Map((opponentTeams || []).map((t: any) => [t.id, t]))

    // Build recent results
    const recentResults = allGames.map((g: any) => {
      const isHome = g.home_team_id === id
      const opponentId = isHome ? g.away_team_id : g.home_team_id
      const opponent = opponentMap.get(opponentId) || { name: 'Unknown', nickname: '???', color: '#666' }

      return {
        opponent: opponent.name,
        opponentNickname: opponent.nickname,
        opponentColor: opponent.color,
        homeScore: g.home_score || 0,
        awayScore: g.away_score || 0,
        homeHits: g.home_hits || 0,
        awayHits: g.away_hits || 0,
        isHome,
        date: g.date_time,
      }
    })

    // Generate player stats by distributing team stats
    const ts = teamStats || {}
    const teamBattingAvg = parseFloat(ts.batting_average) || 0
    const teamHR = ts.home_runs || 0
    const teamRBI = ts.rbi || 0
    const teamSB = ts.stolen_bases || 0
    const teamERA = parseFloat(ts.era) || 0
    const teamK = ts.strikeouts || 0
    const teamSV = ts.saves || 0

    const positionPlayers = (players || []).filter((p: any) => p.position !== 'P')
    const pitcherPlayers = (players || []).filter((p: any) => p.position === 'P')

    const playersWithStats = (players || []).map((player: any) => {
      const isPitcher = player.position === 'P'
      const seed = hashCode(player.id)
      const variation = 0.5 + (Math.abs(seed) % 100) / 100

      if (isPitcher) {
        // Pitcher stats
        const pitcherIndex = pitcherPlayers.findIndex((p: any) => p.id === player.id)
        const nPitchers = pitcherPlayers.length || 1
        const weight = (nPitchers - pitcherIndex) / (nPitchers * (nPitchers + 1) / 2)

        const k = Math.max(0, Math.round(teamK * weight * variation))
        const sv = Math.max(0, Math.round(teamSV * weight * variation * 0.5))
        const era = Math.min(8.0, Math.max(0.5, teamERA * (0.6 + variation * 0.8)))
        const cg = Math.max(0, Math.round(variation * 2))
        const sho = Math.max(0, Math.round(variation * 0.5))

        return {
          id: player.id,
          firstName: player.first_name,
          lastName: player.last_name,
          nickname: player.nickname || null,
          number: player.number || 0,
          position: player.position,
          batHand: player.bat_hand || 'R',
          throwHand: player.throw_hand || 'R',
          photo: player.photo || null,
          teamName: team.name,
          teamNickname: team.nickname,
          teamColor: team.color,
          teamId: team.id,
          teamLogo: team.logo || null,
          avg: 0,
          homeRuns: 0,
          rbi: 0,
          hits: 0,
          doubles: 0,
          triples: 0,
          walks: 0,
          strikeouts: 0,
          stolenBases: 0,
          slg: 0,
          obp: 0,
          ops: 0,
          atBats: 0,
          era: parseFloat(era.toFixed(2)),
          pitcherStrikeouts: k,
          saves: sv,
          completeGames: cg,
          shutouts: sho,
          inningsPitched: played,
          isPitcher: true,
        }
      } else {
        // Batter stats
        const batterIndex = positionPlayers.findIndex((p: any) => p.id === player.id)
        const nBatters = positionPlayers.length || 1
        const weight = (nBatters - batterIndex) / (nBatters * (nBatters + 1) / 2)

        const hr = Math.max(0, Math.round(teamHR * weight * variation))
        const rbi = Math.max(0, Math.round(teamRBI * weight * variation))
        const avg = Math.min(0.450, Math.max(0.150, teamBattingAvg * (0.7 + variation * 0.6)))
        const sb = Math.max(0, Math.round(teamSB * weight * variation))
        const ab = Math.round(80 + (Math.abs(seed) % 120))
        const hits = Math.round(avg * ab)
        const doubles = Math.max(0, Math.round(hits * 0.2 * variation))
        const triples = Math.max(0, Math.round(hits * 0.03 * variation))
        const walks = Math.max(0, Math.round(ab * 0.08 * variation))
        const strikeouts = Math.max(0, Math.round(ab * 0.18 * variation))

        const totalBases = (hits - doubles - triples - hr) + (doubles * 2) + (triples * 3) + (hr * 4)
        const slg = ab > 0 ? parseFloat((totalBases / ab).toFixed(3)) : 0
        const obp = (ab + walks) > 0 ? parseFloat(((hits + walks) / (ab + walks)).toFixed(3)) : 0
        const ops = parseFloat((obp + slg).toFixed(3))

        return {
          id: player.id,
          firstName: player.first_name,
          lastName: player.last_name,
          nickname: player.nickname || null,
          number: player.number || 0,
          position: player.position,
          batHand: player.bat_hand || 'R',
          throwHand: player.throw_hand || 'R',
          photo: player.photo || null,
          teamName: team.name,
          teamNickname: team.nickname,
          teamColor: team.color,
          teamId: team.id,
          teamLogo: team.logo || null,
          avg: parseFloat(avg.toFixed(3)),
          homeRuns: hr,
          rbi,
          hits,
          doubles,
          triples,
          walks,
          strikeouts,
          stolenBases: sb,
          slg,
          obp,
          ops,
          atBats: ab,
          era: 0,
          pitcherStrikeouts: 0,
          saves: 0,
          completeGames: 0,
          shutouts: 0,
          inningsPitched: 0,
          isPitcher: false,
        }
      }
    })

    return NextResponse.json({
      id: team.id,
      name: team.name,
      nickname: team.nickname,
      logo: team.logo || null,
      color: team.color,
      stadium: team.stadium || null,
      players: playersWithStats,
      recentResults,
      stats: {
        played,
        won,
        lost,
        ties,
        pct,
        runsFor,
        runsAgainst,
        runDiff: runsFor - runsAgainst,
        battingAvg: teamBattingAvg,
        homeRuns: teamHR,
        rbi: teamRBI,
        era: teamERA,
        strikeouts: teamK,
        saves: teamSV,
      },
    })
  } catch (error) {
    console.error('Error fetching team detail:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update team (name, nickname, color, logo)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, nickname, color, logo, stadium } = body

    const updateData: any = { updated_at: new Date().toISOString() }
    if (name !== undefined) updateData.name = name
    if (nickname !== undefined) updateData.nickname = nickname
    if (color !== undefined) updateData.color = color
    if (logo !== undefined) updateData.logo = logo
    if (stadium !== undefined) updateData.stadium = stadium

    const { data, error } = await supabase
      .from('teams')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error updating team:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
