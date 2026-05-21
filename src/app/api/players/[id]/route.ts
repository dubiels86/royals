import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { computePlayerStats } from '@/lib/stats-computer'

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
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { data: player, error } = await supabase
      .from('players')
      .select('id, first_name, last_name, nickname, number, position, bat_hand, throw_hand, photo, team_id')
      .eq('id', id)
      .single()

    if (error || !player) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 })
    }

    // Get team info
    const { data: team } = await supabase
      .from('teams')
      .select('id, name, nickname, color, logo')
      .eq('id', player.team_id)
      .single()

    const isPitcher = player.position === 'P'

    // Try to get real stats from match_events
    const realStats = await computePlayerStats(player.id)

    let playerStats: any

    if (realStats?.hasRealStats) {
      const bs = realStats.batterStats
      const ps = realStats.pitcherStats

      if (isPitcher && ps) {
        playerStats = {
          avg: 0, homeRuns: 0, rbi: 0, hits: 0, doubles: 0, triples: 0,
          walks: 0, strikeouts: 0, stolenBases: 0, slg: 0, obp: 0, ops: 0, atBats: 0,
          era: ps.era,
          pitcherStrikeouts: ps.strikeouts,
          saves: ps.saves,
          completeGames: ps.wins,
          shutouts: 0,
          inningsPitched: ps.inningsPitched,
          isPitcher: true,
        }
      } else if (!isPitcher && bs) {
        playerStats = {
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
    if (!playerStats) {
      const seed = hashCode(player.id)
      const variation = 0.5 + (Math.abs(seed) % 100) / 100

      // Get team stats
      const { data: teamStats } = await supabase
        .from('team_stats')
        .select('*')
        .eq('team_id', player.team_id)
        .single()

      const ts = teamStats || {}
      const teamBattingAvg = parseFloat(ts.batting_average) || 0.250
      const teamHR = ts.home_runs || 0
      const teamRBI = ts.rbi || 0
      const teamSB = ts.stolen_bases || 0
      const teamERA = parseFloat(ts.era) || 4.50
      const teamK = ts.strikeouts || 0
      const teamSV = ts.saves || 0

      // Get player ranking within team for stat distribution
      const { data: teammates } = await supabase
        .from('players')
        .select('id, position')
        .eq('team_id', player.team_id)

      const positionTeammates = (teammates || []).filter((t: any) => t.position !== 'P')
      const pitcherTeammates = (teammates || []).filter((t: any) => t.position === 'P')

      if (isPitcher) {
        const idx = pitcherTeammates.findIndex((p: any) => p.id === player.id)
        const n = pitcherTeammates.length || 1
        const weight = (n - idx) / (n * (n + 1) / 2)

        const k = Math.max(0, Math.round(teamK * weight * variation))
        const sv = Math.max(0, Math.round(teamSV * weight * variation * 0.5))
        const era = Math.min(8.0, Math.max(0.5, teamERA * (0.6 + variation * 0.8)))
        const cg = Math.max(0, Math.round(variation * 2))
        const sho = Math.max(0, Math.round(variation * 0.5))

        // Get team game count for IP
        const { count: teamGames } = await supabase
          .from('games')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'finished')
          .or(`home_team_id.eq.${player.team_id},away_team_id.eq.${player.team_id}`)

        playerStats = {
          avg: 0, homeRuns: 0, rbi: 0, hits: 0, doubles: 0, triples: 0,
          walks: 0, strikeouts: 0, stolenBases: 0, slg: 0, obp: 0, ops: 0, atBats: 0,
          era: parseFloat(era.toFixed(2)),
          pitcherStrikeouts: k,
          saves: sv,
          completeGames: cg,
          shutouts: sho,
          inningsPitched: teamGames || 0,
          isPitcher: true,
        }
      } else {
        const idx = positionTeammates.findIndex((p: any) => p.id === player.id)
        const n = positionTeammates.length || 1
        const weight = (n - idx) / (n * (n + 1) / 2)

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

        playerStats = {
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
    }

    // Get recent games for this player's team
    const { data: recentGames } = await supabase
      .from('games')
      .select('id, date_time, status, home_score, away_score, home_team_id, away_team_id')
      .or(`home_team_id.eq.${player.team_id},away_team_id.eq.${player.team_id}`)
      .eq('status', 'finished')
      .order('date_time', { ascending: false })
      .limit(5)

    // Get opponent info
    const gameOpponentIds = (recentGames || []).map((g: any) =>
      g.home_team_id === player.team_id ? g.away_team_id : g.home_team_id
    )

    const { data: opponentTeams } = await supabase
      .from('teams')
      .select('id, name, nickname, color')
      .in('id', gameOpponentIds)

    const opponentMap = new Map((opponentTeams || []).map((t: any) => [t.id, t]))

    const recentMatches = (recentGames || []).map((g: any) => {
      const isHome = g.home_team_id === player.team_id
      const opponentId = isHome ? g.away_team_id : g.home_team_id
      const opponent = opponentMap.get(opponentId) || { name: 'Unknown', nickname: '???', color: '#666' }

      return {
        matchId: g.id,
        date: g.date_time,
        opponent: opponent.name,
        opponentNickname: opponent.nickname,
        opponentColor: opponent.color,
        isHome,
        homeScore: g.home_score || 0,
        awayScore: g.away_score || 0,
      }
    })

    return NextResponse.json({
      id: player.id,
      firstName: player.first_name,
      lastName: player.last_name,
      nickname: player.nickname || null,
      number: player.number || 0,
      position: player.position,
      batHand: player.bat_hand || 'R',
      throwHand: player.throw_hand || 'R',
      photo: player.photo || null,
      teamName: team?.name || '',
      teamNickname: team?.nickname || '',
      teamColor: team?.color || '#666',
      teamId: player.team_id,
      teamLogo: team?.logo || null,
      ...playerStats,
      recentMatches,
    })
  } catch (error) {
    console.error('Error fetching player detail:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update player
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { first_name, last_name, nickname, number, position, bat_hand, throw_hand, photo, team_id } = body

    const updateData: any = { updated_at: new Date().toISOString() }
    if (first_name !== undefined) updateData.first_name = first_name
    if (last_name !== undefined) updateData.last_name = last_name
    if (nickname !== undefined) updateData.nickname = nickname
    if (number !== undefined) updateData.number = number
    if (position !== undefined) updateData.position = position
    if (bat_hand !== undefined) updateData.bat_hand = bat_hand
    if (throw_hand !== undefined) updateData.throw_hand = throw_hand
    if (photo !== undefined) updateData.photo = photo
    if (team_id !== undefined) updateData.team_id = team_id

    const { data, error } = await supabase
      .from('players')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error updating player:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete player (with constraint: cannot delete if player has registered statistics)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // First, check if the player exists
    const { data: player, error: playerError } = await supabase
      .from('players')
      .select('id, first_name, last_name, team_id')
      .eq('id', id)
      .single()

    if (playerError || !player) {
      return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 })
    }

    // Check if the player has registered statistics in match_events table
    const { data: matchEvents, error: meError } = await supabase
      .from('match_events')
      .select('id')
      .eq('player_id', id)
      .limit(1)

    // If match_events table exists and player has events, block deletion
    if (!meError && matchEvents && matchEvents.length > 0) {
      return NextResponse.json(
        { error: 'No se puede eliminar este jugador porque tiene estadísticas registradas en partidos' },
        { status: 409 }
      )
    }

    // Fallback: Check if the player's team has finished games
    if (player.team_id) {
      const { count: teamGames } = await supabase
        .from('games')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'finished')
        .or(`home_team_id.eq.${player.team_id},away_team_id.eq.${player.team_id}`)

      if (teamGames && teamGames > 0) {
        return NextResponse.json(
          { error: `No se puede eliminar a ${player.first_name} ${player.last_name} porque su equipo tiene ${teamGames} partido(s) jugado(s) con estadísticas registradas` },
          { status: 409 }
        )
      }
    }

    // Safe to delete
    const { error: deleteError } = await supabase
      .from('players')
      .delete()
      .eq('id', id)

    if (deleteError) throw deleteError

    return NextResponse.json({ message: 'Jugador eliminado correctamente' })
  } catch (error) {
    console.error('Error deleting player:', error)
    return NextResponse.json({ error: 'Error al eliminar jugador' }, { status: 500 })
  }
}
