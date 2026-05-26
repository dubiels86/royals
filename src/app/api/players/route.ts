import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { computeRealPlayerStats } from '@/lib/stats-computer'
import { requireSuperAdmin } from '@/lib/auth'

// POST - Create a new player
export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin()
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
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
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

    // Get real stats from match_events ONLY
    const realStatsMap = await computeRealPlayerStats()

    const result = filtered.map((player: any) => {
      const team = teamMap.get(player.team_id) || { name: 'Unknown', nickname: '???', color: '#666', logo: null }
      const isPitcher = player.position === 'P'
      const realStats = realStatsMap.get(player.id)

      // Default empty stats
      const emptyBatterStats = {
        avg: 0, homeRuns: 0, rbi: 0, hits: 0, doubles: 0, triples: 0,
        walks: 0, strikeouts: 0, stolenBases: 0, slg: 0, obp: 0, ops: 0, atBats: 0,
      }
      const emptyPitcherStats = {
        era: 0, pitcherStrikeouts: 0, saves: 0, completeGames: 0, shutouts: 0, inningsPitched: 0,
      }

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
            ...emptyPitcherStats,
            isPitcher: false,
            hasStats: true,
          }
        }
      }

      // No real stats - return empty/zero stats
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
        ...emptyBatterStats,
        ...emptyPitcherStats,
        isPitcher,
        hasStats: false,
      }
    })

    // Sort: non-pitchers by name, pitchers by name
    result.sort((a: any, b: any) => {
      if (a.isPitcher && !b.isPitcher) return 1
      if (!a.isPitcher && b.isPitcher) return -1
      return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`)
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching players:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
