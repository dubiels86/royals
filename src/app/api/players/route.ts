import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { computeRealPlayerStats } from '@/lib/stats-computer'

function hashCode(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  return hash
}

// POST - Create a new player
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { first_name, last_name, nickname, number, position, bat_hand, throw_hand, team_id, photo } = body

    if (!first_name || !last_name) {
      return NextResponse.json({ error: 'Nombre y apellido son requeridos' }, { status: 400 })
    }

    if (!team_id) {
      return NextResponse.json({ error: 'El equipo es requerido' }, { status: 400 })
    }

    // Verify team exists
    const { data: team, error: teamError } = await supabase
      .from('teams')
      .select('id')
      .eq('id', team_id)
      .single()

    if (teamError || !team) {
      return NextResponse.json({ error: 'El equipo no existe' }, { status: 400 })
    }

    const insertData: any = {
      first_name,
      last_name,
      nickname: nickname || null,
      number: number || null,
      position: position || 'DH',
      bat_hand: bat_hand || 'R',
      throw_hand: throw_hand || 'R',
      team_id,
      photo: photo || null,
    }

    const { data, error } = await supabase
      .from('players')
      .insert(insertData)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('Error creating player:', error)
    return NextResponse.json({ error: 'Error al crear jugador' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const search = searchParams.get('search')
    const position = searchParams.get('position')

    let query = supabase
      .from('players')
      .select('id, first_name, last_name, nickname, number, position, bat_hand, throw_hand, photo, team_id')

    if (position && position !== 'Todos') {
      query = query.eq('position', position)
    }

    const { data: players, error } = await query.order('last_name')

    if (error) throw error

    if (!players || players.length === 0) {
      return NextResponse.json([])
    }

    // Search filter
    let filtered = players
    if (search) {
      const searchLower = search.toLowerCase()
      filtered = players.filter((p: any) =>
        p.first_name?.toLowerCase().includes(searchLower) ||
        p.last_name?.toLowerCase().includes(searchLower) ||
        p.nickname?.toLowerCase().includes(searchLower)
      )
    }

    // Get team info
    const teamIds = [...new Set(filtered.map((p: any) => p.team_id))]
    const { data: teams } = await supabase
      .from('teams')
      .select('id, name, nickname, color, logo')
      .in('id', teamIds)

    const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

    // Get team stats for synthetic stat distribution
    const { data: teamStatsData } = await supabase
      .from('team_stats')
      .select('team_id, batting_average, home_runs, rbi, stolen_bases, era, strikeouts, saves')

    const teamStatsMap = new Map((teamStatsData || []).map((ts: any) => [ts.team_id, ts]))

    // Get player counts per team for distribution
    const { data: allPlayers } = await supabase
      .from('players')
      .select('id, team_id, position')
    
    const positionPlayersByTeam = new Map<string, any[]>()
    const pitcherPlayersByTeam = new Map<string, any[]>()
    for (const p of allPlayers || []) {
      if (p.position === 'P') {
        const list = pitcherPlayersByTeam.get(p.team_id) || []
        list.push(p)
        pitcherPlayersByTeam.set(p.team_id, list)
      } else {
        const list = positionPlayersByTeam.get(p.team_id) || []
        list.push(p)
        positionPlayersByTeam.set(p.team_id, list)
      }
    }

    // Try to get real stats from match_events
    const realStatsMap = await computeRealPlayerStats()

    const result = filtered.map((player: any) => {
      const team = teamMap.get(player.team_id) || { name: 'Unknown', nickname: '???', color: '#666', logo: null }
      const isPitcher = player.position === 'P'
      const realStats = realStatsMap.get(player.id)

      // If player has real stats, use them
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
            teamNickname: team.nickname || '',
            teamColor: team.color,
            teamId: player.team_id,
            teamLogo: team.logo || null,
            avg: 0, homeRuns: 0, rbi: 0, hits: 0, doubles: 0, triples: 0,
            walks: 0, strikeouts: 0, stolenBases: 0, slg: 0, obp: 0, ops: 0, atBats: 0,
            era: ps.era,
            pitcherStrikeouts: ps.strikeouts,
            saves: ps.saves,
            completeGames: ps.wins, // approximate
            shutouts: 0,
            inningsPitched: ps.inningsPitched,
            isPitcher: true,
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
            teamNickname: team.nickname || '',
            teamColor: team.color,
            teamId: player.team_id,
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
            era: 0, pitcherStrikeouts: 0, saves: 0, completeGames: 0, shutouts: 0, inningsPitched: 0,
            isPitcher: false,
          }
        }
      }

      // Fallback to synthetic stats
      const ts = teamStatsMap.get(player.team_id) || {}
      const seed = hashCode(player.id)
      const variation = 0.5 + (Math.abs(seed) % 100) / 100

      if (isPitcher) {
        const pitchers = pitcherPlayersByTeam.get(player.team_id) || []
        const idx = pitchers.findIndex((p: any) => p.id === player.id)
        const n = pitchers.length || 1
        const weight = (n - idx) / (n * (n + 1) / 2)

        const teamERA = parseFloat(ts.era) || 4.50
        const teamK = ts.strikeouts || 0
        const teamSV = ts.saves || 0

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
          teamNickname: team.nickname || '',
          teamColor: team.color,
          teamId: player.team_id,
          teamLogo: team.logo || null,
          avg: 0, homeRuns: 0, rbi: 0, hits: 0, doubles: 0, triples: 0,
          walks: 0, strikeouts: 0, stolenBases: 0, slg: 0, obp: 0, ops: 0, atBats: 0,
          era: parseFloat(era.toFixed(2)),
          pitcherStrikeouts: k,
          saves: sv,
          completeGames: cg,
          shutouts: sho,
          inningsPitched: 0,
          isPitcher: true,
        }
      } else {
        const batters = positionPlayersByTeam.get(player.team_id) || []
        const idx = batters.findIndex((p: any) => p.id === player.id)
        const n = batters.length || 1
        const weight = (n - idx) / (n * (n + 1) / 2)

        const teamBattingAvg = parseFloat(ts.batting_average) || 0.250
        const teamHR = ts.home_runs || 0
        const teamRBI = ts.rbi || 0
        const teamSB = ts.stolen_bases || 0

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
          teamNickname: team.nickname || '',
          teamColor: team.color,
          teamId: player.team_id,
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
          era: 0, pitcherStrikeouts: 0, saves: 0, completeGames: 0, shutouts: 0, inningsPitched: 0,
          isPitcher: false,
        }
      }
    })

    // Sort: non-pitchers by HR, pitchers by ERA
    result.sort((a: any, b: any) => {
      if (a.isPitcher && !b.isPitcher) return 1
      if (!a.isPitcher && b.isPitcher) return -1
      if (a.isPitcher && b.isPitcher) return a.era - b.era
      return b.homeRuns - a.homeRuns
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching players:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
