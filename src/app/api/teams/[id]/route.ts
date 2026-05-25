import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { computeRealPlayerStats } from '@/lib/stats-computer'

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

    // Get team stats (real aggregate stats)
    const { data: teamStats } = await supabase
      .from('team_stats')
      .select('*')
      .eq('team_id', id)
      .single()

    const ts = teamStats || {}
    const teamBattingAvg = parseFloat(ts.batting_average) || 0
    const teamHR = ts.home_runs || 0
    const teamRBI = ts.rbi || 0
    const teamSB = ts.stolen_bases || 0
    const teamERA = parseFloat(ts.era) || 0
    const teamK = ts.strikeouts || 0
    const teamSV = ts.saves || 0

    // Get players
    const { data: players } = await supabase
      .from('players')
      .select('id, first_name, last_name, nickname, number, position, bat_hand, throw_hand, photo, team_id')
      .eq('team_id', id)
      .order('position', { ascending: true })

    // Get real stats from match_events ONLY
    const realStatsMap = await computeRealPlayerStats()

    const playersWithStats = (players || []).map((player: any) => {
      const isPitcher = player.position.split(',').map((p: string) => p.trim()).includes('P')
      const realStats = realStatsMap.get(player.id)

      // Default empty stats
      const emptyBatterStats = {
        avg: 0, homeRuns: 0, rbi: 0, hits: 0, doubles: 0, triples: 0,
        walks: 0, strikeouts: 0, stolenBases: 0, slg: 0, obp: 0, ops: 0, atBats: 0,
      }
      const emptyPitcherStats = {
        era: 0, pitcherStrikeouts: 0, saves: 0, completeGames: 0, shutouts: 0, inningsPitched: 0,
      }

      if (realStats?.hasRealStats) {
        const bs = realStats.batterStats
        const ps = realStats.pitcherStats

        if (isPitcher && ps) {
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
            ...emptyBatterStats,
            era: ps.era,
            pitcherStrikeouts: ps.strikeouts,
            saves: ps.saves,
            completeGames: ps.wins,
            shutouts: 0,
            inningsPitched: ps.inningsPitched,
            isPitcher: true,
            hasStats: true,
          }
        } else if (!isPitcher && bs) {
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
            avg: bs.avg,
            homeRuns: bs.homeRuns,
            rbi: bs.rbi,
            hits: bs.hits,
            doubles: bs.doubles,
            triples: bs.triples,
            walks: bs.walks,
            strikeouts: bs.strikeouts,
            stolenBases: bs.stolenBases,
            slg: bs.slg,
            obp: bs.obp,
            ops: bs.ops,
            atBats: bs.atBats,
            ...emptyPitcherStats,
            isPitcher: false,
            hasStats: true,
          }
        }
      }

      // No real stats - return empty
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
        ...emptyBatterStats,
        ...emptyPitcherStats,
        isPitcher,
        hasStats: false,
      }
    })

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
