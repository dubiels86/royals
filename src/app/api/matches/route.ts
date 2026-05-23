import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const roundParam = searchParams.get('round')

    // Get all games with team info - include home_errors/away_errors if column exists
    let query = supabase
      .from('games')
      .select('id, date_time, status, home_team_id, away_team_id, home_score, away_score, home_hits, away_hits, home_errors, away_errors, inning, inning_half, stadium, league_id')
      .order('date_time', { ascending: true })

    const { data: games, error } = await query

    if (error) {
      // If home_errors/away_errors columns don't exist, try without them
      if (error.message?.includes('home_errors') || error.message?.includes('away_errors') || error.message?.includes('column')) {
        const { data: gamesFallback, error: error2 } = await supabase
          .from('games')
          .select('id, date_time, status, home_team_id, away_team_id, home_score, away_score, home_hits, away_hits, inning, inning_half, stadium, league_id')
          .order('date_time', { ascending: true })
        
        if (error2) throw error2
        return processGames(gamesFallback || [], roundParam, false)
      }
      throw error
    }

    return processGames(games || [], roundParam, true)
  } catch (error) {
    console.error('Error fetching matches:', error)
    return NextResponse.json({ error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 })
  }
}

async function processGames(games: any[], roundParam: string | null, hasErrorsColumns: boolean) {
  if (games.length === 0) {
    return NextResponse.json([])
  }

  // Get all team IDs
  const teamIds = [...new Set(games.flatMap((g: any) => [g.home_team_id, g.away_team_id]))]

  const { data: teams, error: teamsError } = await supabase
    .from('teams')
    .select('id, name, nickname, color, logo')
    .in('id', teamIds)

  if (teamsError) {
    console.error('Error fetching teams for matches:', teamsError)
  }

  const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

  // Sort games by date
  const sortedGames = [...games].sort((a: any, b: any) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime())
  
  // Assign rounds: group all games by date, merge dates within 4 days into same round
  const gameRoundMap = new Map<string, number>()
  const dateGroups = new Map<string, any[]>()
  
  for (const g of sortedGames) {
    const dateStr = new Date(g.date_time).toISOString().split('T')[0]
    const list = dateGroups.get(dateStr) || []
    list.push(g)
    dateGroups.set(dateStr, list)
  }

  const sortedDates = [...dateGroups.keys()].sort()
  let currentRound = 1
  let lastDate: Date | null = null

  for (const dateStr of sortedDates) {
    const date = new Date(dateStr)
    if (lastDate && (date.getTime() - lastDate.getTime()) > 4 * 24 * 60 * 60 * 1000) {
      currentRound++
    }
    for (const g of dateGroups.get(dateStr) || []) {
      gameRoundMap.set(g.id, currentRound)
    }
    lastDate = date
  }

  // Build result
  const result = sortedGames.map((g: any) => {
    const homeTeam = teamMap.get(g.home_team_id) || { id: g.home_team_id, name: 'Unknown', nickname: '???', color: '#666', logo: null }
    const awayTeam = teamMap.get(g.away_team_id) || { id: g.away_team_id, name: 'Unknown', nickname: '???', color: '#666', logo: null }

    return {
      id: g.id,
      round: gameRoundMap.get(g.id) || 1,
      date: g.date_time,
      status: g.status === 'finished' ? 'FINISHED' : g.status === 'live' ? 'LIVE' : 'SCHEDULED',
      homeScore: g.home_score || 0,
      awayScore: g.away_score || 0,
      homeHits: g.home_hits || 0,
      awayHits: g.away_hits || 0,
      homeErrors: hasErrorsColumns ? (g.home_errors || 0) : 0,
      awayErrors: hasErrorsColumns ? (g.away_errors || 0) : 0,
      innings: g.inning || 9,
      stadium: g.stadium || null,
      homeTeam: {
        id: homeTeam.id,
        name: homeTeam.name,
        nickname: homeTeam.nickname,
        color: homeTeam.color,
        logo: homeTeam.logo || null,
      },
      awayTeam: {
        id: awayTeam.id,
        name: awayTeam.name,
        nickname: awayTeam.nickname,
        color: awayTeam.color,
        logo: awayTeam.logo || null,
      },
    }
  })

  // Filter by round if requested
  if (roundParam) {
    const round = parseInt(roundParam)
    return NextResponse.json(result.filter((m: any) => m.round === round))
  }

  return NextResponse.json(result)
}
