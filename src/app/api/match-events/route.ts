import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'

// GET /api/match-events?game_id=xxx - Get all events for a game
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const gameId = searchParams.get('game_id')
    const playerId = searchParams.get('player_id')

    if (gameId) {
      // Get all events for a specific game, with player info
      const { data: events, error } = await supabase
        .from('match_events')
        .select('id, game_id, player_id, event_type, inning, value, description, created_at, updated_at, players(id, first_name, last_name, nickname, number, position, team_id)')
        .eq('game_id', gameId)
        .order('created_at', { ascending: true })

      if (error) throw error

      // Get team info for players
      const playerIds = [...new Set((events || []).map((e: any) => e.player_id))]
      const teamIds: string[] = []

      if (playerIds.length > 0) {
        const { data: playersData } = await supabase
          .from('players')
          .select('id, team_id')
          .in('id', playerIds)

        for (const p of playersData || []) {
          if (p.team_id && !teamIds.includes(p.team_id)) {
            teamIds.push(p.team_id)
          }
        }
      }

      const { data: teams } = await supabase
        .from('teams')
        .select('id, name, nickname, color, logo')
        .in('id', teamIds.length > 0 ? teamIds : ['00000000-0000-0000-0000-000000000000'])

      const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))
      const playerTeamMap = new Map<string, string>()

      if (playerIds.length > 0) {
        const { data: playersData } = await supabase
          .from('players')
          .select('id, team_id')
          .in('id', playerIds)

        for (const p of playersData || []) {
          playerTeamMap.set(p.id, p.team_id)
        }
      }

      // Group events by player
      const eventsByPlayer = new Map<string, any[]>()
      for (const event of events || []) {
        const list = eventsByPlayer.get(event.player_id) || []
        list.push(event)
        eventsByPlayer.set(event.player_id, list)
      }

      // Build player stats summary
      const playerStatsList = []
      for (const [playerId, playerEvents] of eventsByPlayer) {
        const playerInfo = playerEvents[0]?.players as any
        const teamId = playerTeamMap.get(playerId) || ''
        const team = teamMap.get(teamId) || { name: '', nickname: '', color: '#666', logo: null }

        const stats: Record<string, number> = {}
        for (const event of playerEvents) {
          stats[event.event_type] = (stats[event.event_type] || 0) + (event.value || 1)
        }

        playerStatsList.push({
          playerId,
          firstName: playerInfo?.first_name || '',
          lastName: playerInfo?.last_name || '',
          nickname: playerInfo?.nickname || null,
          number: playerInfo?.number || 0,
          position: playerInfo?.position || '',
          teamId,
          teamName: team.name,
          teamNickname: team.nickname || '',
          teamColor: team.color,
          teamLogo: team.logo || null,
          stats,
          events: playerEvents.map((e: any) => ({
            id: e.id,
            eventType: e.event_type,
            inning: e.inning,
            value: e.value,
            description: e.description,
          })),
        })
      }

      return NextResponse.json({
        gameId,
        players: playerStatsList,
        totalEvents: (events || []).length,
      })
    }

    if (playerId) {
      // Get all events for a specific player
      const { data: events, error } = await supabase
        .from('match_events')
        .select('id, game_id, player_id, event_type, inning, value, description, created_at')
        .eq('player_id', playerId)
        .order('created_at', { ascending: false })

      if (error) throw error

      return NextResponse.json({ playerId, events: events || [] })
    }

    return NextResponse.json({ error: 'game_id or player_id is required' }, { status: 400 })
  } catch (error) {
    console.error('Error fetching match events:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/match-events - Bulk save events for a game
// Auto-calculates game scores from player stats
export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin()
    const body = await request.json()
    const { game_id, events, finalize } = body

    if (!game_id) {
      return NextResponse.json({ error: 'game_id es requerido' }, { status: 400 })
    }

    if (!events || !Array.isArray(events)) {
      return NextResponse.json({ error: 'events array es requerido' }, { status: 400 })
    }

    // Verify the game exists
    const { data: game, error: gameError } = await supabase
      .from('games')
      .select('id, status, home_team_id, away_team_id')
      .eq('id', game_id)
      .single()

    if (gameError || !game) {
      return NextResponse.json({ error: 'El partido no existe' }, { status: 404 })
    }

    // First, delete all existing events for this game
    const { error: deleteError } = await supabase
      .from('match_events')
      .delete()
      .eq('game_id', game_id)

    if (deleteError) throw deleteError

    // Then insert all new events
    let insertedCount = 0
    if (events.length > 0) {
      const insertData = events.map((event: any) => ({
        game_id,
        player_id: event.player_id,
        event_type: event.event_type,
        inning: event.inning || null,
        value: event.value || 1,
        description: event.description || null,
      }))

      const { data: inserted, error: insertError } = await supabase
        .from('match_events')
        .insert(insertData)
        .select()

      if (insertError) throw insertError
      insertedCount = inserted.length
    }

    // Auto-calculate game scores from player stats
    // Get player -> team mapping
    const playerIds = [...new Set(events.map((e: any) => e.player_id))]
    let homeScore = 0
    let awayScore = 0
    let homeHits = 0
    let awayHits = 0

    if (playerIds.length > 0) {
      const { data: playersData } = await supabase
        .from('players')
        .select('id, team_id')
        .in('id', playerIds)

      const playerTeamMap = new Map((playersData || []).map((p: any) => [p.id, p.team_id]))

      // Calculate runs (R) and hits (H) per team
      for (const event of events) {
        const teamId = playerTeamMap.get(event.player_id)
        if (!teamId) continue

        // Runs: sum of "R" events
        if (event.event_type === 'R') {
          if (teamId === game.home_team_id) {
            homeScore += event.value || 1
          } else if (teamId === game.away_team_id) {
            awayScore += event.value || 1
          }
        }

        // Hits: sum of "H" events
        if (event.event_type === 'H') {
          if (teamId === game.home_team_id) {
            homeHits += event.value || 1
          } else if (teamId === game.away_team_id) {
            awayHits += event.value || 1
          }
        }
      }
    }

    // Update game with calculated scores
    const gameUpdate: any = {
      home_score: homeScore,
      away_score: awayScore,
      home_hits: homeHits,
      away_hits: awayHits,
      updated_at: new Date().toISOString(),
    }

    // If finalize flag is set, or if there are events and game is scheduled, mark as finished
    if (finalize || (insertedCount > 0 && game.status === 'scheduled')) {
      gameUpdate.status = 'finished'
    }

    const { error: updateError } = await supabase
      .from('games')
      .update(gameUpdate)
      .eq('id', game_id)

    if (updateError) {
      console.error('Error updating game scores:', updateError)
      // Don't fail the whole request, just log the error
    }

    return NextResponse.json({
      success: true,
      message: `${insertedCount} eventos guardados. Resultado: ${homeScore}-${awayScore}, H: ${homeHits}-${awayHits}`,
      eventsCount: insertedCount,
      gameResult: {
        homeScore,
        awayScore,
        homeHits,
        awayHits,
      },
    })
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error saving match events:', error)
    return NextResponse.json({ error: 'Error al guardar eventos del partido' }, { status: 500 })
  }
}

// DELETE /api/match-events?game_id=xxx - Delete all events for a game
export async function DELETE(request: NextRequest) {
  try {
    await requireSuperAdmin()
    const { searchParams } = request.nextUrl
    const gameId = searchParams.get('game_id')

    if (!gameId) {
      return NextResponse.json({ error: 'game_id es requerido' }, { status: 400 })
    }

    const { error } = await supabase
      .from('match_events')
      .delete()
      .eq('game_id', gameId)

    if (error) throw error

    return NextResponse.json({ success: true, message: 'Eventos del partido eliminados' })
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error deleting match events:', error)
    return NextResponse.json({ error: 'Error al eliminar eventos' }, { status: 500 })
  }
}
