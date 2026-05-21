import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/auth'

// PUT /api/games/[id] - Update game result (score, hits, errors, status)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    const body = await request.json()
    const { home_score, away_score, home_hits, away_hits, home_errors, away_errors, status } = body

    // Verify game exists
    const { data: game, error: gameError } = await supabase
      .from('games')
      .select('id, status, home_team_id, away_team_id')
      .eq('id', id)
      .single()

    if (gameError || !game) {
      return NextResponse.json({ error: 'Partido no encontrado' }, { status: 404 })
    }

    const updateData: any = { updated_at: new Date().toISOString() }
    if (home_score !== undefined) updateData.home_score = home_score
    if (away_score !== undefined) updateData.away_score = away_score
    if (home_hits !== undefined) updateData.home_hits = home_hits
    if (away_hits !== undefined) updateData.away_hits = away_hits
    if (home_errors !== undefined) updateData.home_errors = home_errors
    if (away_errors !== undefined) updateData.away_errors = away_errors
    if (status !== undefined) updateData.status = status

    const { data, error } = await supabase
      .from('games')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      // If home_errors column doesn't exist, try without it
      if (error.message?.includes('home_errors') || error.message?.includes('away_errors')) {
        delete updateData.home_errors
        delete updateData.away_errors
        const { data: data2, error: error2 } = await supabase
          .from('games')
          .update(updateData)
          .eq('id', id)
          .select()
          .single()

        if (error2) throw error2
        return NextResponse.json(data2)
      }
      throw error
    }

    return NextResponse.json(data)
  } catch (error: any) {
    if (error.message?.includes('No autorizado')) {
      return NextResponse.json({ error: error.message }, { status: 403 })
    }
    console.error('Error updating game:', error)
    return NextResponse.json({ error: 'Error al actualizar partido' }, { status: 500 })
  }
}
