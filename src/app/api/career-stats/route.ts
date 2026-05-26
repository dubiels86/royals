import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'

// PUT /api/career-stats - Update career stats for a player
// Replaces all match_events for a player with new career totals
export async function PUT(request: NextRequest) {
  try {
    await requireSuperAdmin()

    const body = await request.json()
    const { player_id, stats } = body

    if (!player_id) {
      return NextResponse.json({ error: 'player_id es requerido' }, { status: 400 })
    }

    if (!stats || typeof stats !== 'object') {
      return NextResponse.json({ error: 'stats object es requerido' }, { status: 400 })
    }

    // Verify the player exists
    const { data: player, error: playerError } = await supabase
      .from('players')
      .select('id, first_name, last_name, position, team_id')
      .eq('id', player_id)
      .single()

    if (playerError || !player) {
      return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 })
    }

    // Find or create a "career" game for this player's team
    // We use a special approach: find the latest game for this team, or create a virtual one
    const { data: teamGames } = await supabase
      .from('games')
      .select('id')
      .or(`home_team_id.eq.${player.team_id},away_team_id.eq.${player.team_id}`)
      .order('date_time', { ascending: false })
      .limit(1)

    let gameId: string

    if (teamGames && teamGames.length > 0) {
      gameId = teamGames[0].id
    } else {
      // No games exist yet - we need one to attach events to
      // Create a placeholder game
      const { data: newGame, error: gameError } = await supabase
        .from('games')
        .insert({
          date_time: new Date().toISOString(),
          status: 'career_stats',
          home_team_id: player.team_id,
          away_team_id: player.team_id,
          round: 0,
          season: 'career',
        })
        .select('id')
        .single()

      if (gameError || !newGame) {
        return NextResponse.json({ error: 'Error al crear registro de estadísticas' }, { status: 500 })
      }
      gameId = newGame.id
    }

    // Delete all existing match_events for this player
    const { error: deleteError } = await supabase
      .from('match_events')
      .delete()
      .eq('player_id', player_id)

    if (deleteError) throw deleteError

    // Build new events from the provided stats
    const events: { game_id: string; player_id: string; event_type: string; value: number }[] = []

    for (const [eventType, value] of Object.entries(stats)) {
      const numValue = Number(value)
      if (numValue > 0) {
        events.push({
          game_id: gameId,
          player_id,
          event_type: eventType,
          value: numValue,
        })
      }
    }

    let insertedCount = 0
    if (events.length > 0) {
      const { data: inserted, error: insertError } = await supabase
        .from('match_events')
        .insert(events)
        .select()

      if (insertError) throw insertError
      insertedCount = inserted.length
    }

    // Invalidate team stats cache by recalculating
    // Recalculate team_stats from all players' match_events
    await recalculateTeamStats(player.team_id)

    return NextResponse.json({
      success: true,
      message: `Estadísticas de ${player.first_name} ${player.last_name} actualizadas (${insertedCount} eventos)`,
      eventsCount: insertedCount,
    })
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error updating career stats:', error)
    return NextResponse.json({ error: 'Error al actualizar estadísticas de por vida' }, { status: 500 })
  }
}

// Helper to recalculate team_stats from all players' match_events
async function recalculateTeamStats(teamId: string) {
  try {
    // Get all players for this team
    const { data: players } = await supabase
      .from('players')
      .select('id')
      .eq('team_id', teamId)

    if (!players || players.length === 0) return

    const playerIds = players.map((p: any) => p.id)

    // Get all match_events for these players
    const { data: events } = await supabase
      .from('match_events')
      .select('event_type, value')
      .in('player_id', playerIds)

    if (!events) return

    // Aggregate
    const totals: Record<string, number> = {}
    for (const event of events) {
      totals[event.event_type] = (totals[event.event_type] || 0) + (event.value || 1)
    }

    const get = (k: string) => totals[k] || 0

    // Compute team batting stats
    const ab = get('AB'), h = get('H'), doubles = get('2B'), triples = get('3B'), hr = get('HR')
    const rbi = get('RBI'), bb = get('BB'), so = get('SO'), sb = get('SB')
    const hbp = get('HBP'), sf = get('SF')
    const singles = Math.max(0, h - doubles - triples - hr)
    const totalBases = singles + doubles * 2 + triples * 3 + hr * 4
    const battingAvg = ab > 0 ? (h / ab).toFixed(4) : '0'
    const slg = ab > 0 ? (totalBases / ab).toFixed(4) : '0'
    const obp = (ab + bb + hbp + sf) > 0 ? ((h + bb + hbp) / (ab + bb + hbp + sf)).toFixed(4) : '0'

    // Compute team pitching stats
    const ip = get('IP'), k = get('K'), er = get('ER')
    const hAllowed = get('H_ALLOWED'), bbAllowed = get('BB_ALLOWED')
    const ipDec = ip / 3
    const era = ipDec > 0 ? ((er * 9) / ipDec).toFixed(2) : '0'
    const whip = ipDec > 0 ? ((hAllowed + bbAllowed) / ipDec).toFixed(2) : '0'

    // Upsert team_stats
    const { error } = await supabase
      .from('team_stats')
      .upsert({
        team_id: teamId,
        batting_average: battingAvg,
        home_runs: hr,
        rbi: rbi,
        era: era,
        strikeouts: so,
        saves: get('SV'),
        on_base_percentage: obp,
        slugging_percentage: slg,
        whip: whip,
        walks: bb,
        stolen_bases: sb,
        fielding_percentage: '0',
        errors: 0,
        assists: 0,
        double_plays: 0,
        complete_games: get('W'),
        updated_at: new Date().toISOString(),
      }, { onConflict: 'team_id' })

    if (error) {
      console.error('Error updating team_stats:', error)
    }
  } catch (err) {
    console.error('Error recalculating team stats:', err)
  }
}
