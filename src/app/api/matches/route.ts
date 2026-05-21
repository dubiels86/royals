import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const roundParam = searchParams.get('round')

    // Get all games with team info
    let query = supabase
      .from('games')
      .select('id, date_time, status, home_team_id, away_team_id, home_score, away_score, home_hits, away_hits, inning, inning_half, stadium, league_id')
      .order('date_time', { ascending: true })

    const { data: games, error } = await query

    if (error) throw error

    if (!games || games.length === 0) {
      return NextResponse.json([])
    }

    // Get all team IDs
    const teamIds = [...new Set(games.flatMap((g: any) => [g.home_team_id, g.away_team_id]))]

    const { data: teams } = await supabase
      .from('teams')
      .select('id, name, nickname, color, logo')
      .in('id', teamIds)

    const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

    // Calculate rounds based on date groupings (each set of games on the same day = one jornada)
    // Group by date (day)
    const gameDates = [...new Set(games.map((g: any) => new Date(g.date_time).toDateString()))]
    
    // Better approach: group games into rounds of 10 (since there are 10 teams per group, 5 games per round)
    // Sort by date, then assign rounds
    const sortedGames = [...games].sort((a: any, b: any) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime())
    
    // Group by league, then by date clusters
    const gamesByLeague = new Map<string, any[]>()
    for (const g of sortedGames) {
      const lid = g.league_id
      const list = gamesByLeague.get(lid) || []
      list.push(g)
      gamesByLeague.set(lid, list)
    }

    // Assign rounds per league
    const gameRoundMap = new Map<string, number>()
    let roundCounter = 1

    for (const [leagueId, leagueGames] of gamesByLeague) {
      // Group by date
      const dateGroups = new Map<string, any[]>()
      for (const g of leagueGames) {
        const dateStr = new Date(g.date_time).toISOString().split('T')[0]
        const list = dateGroups.get(dateStr) || []
        list.push(g)
        dateGroups.set(dateStr, list)
      }

      // Each date is a potential jornada
      // Merge dates that are close together (within 3 days) into the same jornada
      const sortedDates = [...dateGroups.keys()].sort()
      let currentRound = roundCounter
      let lastDate: Date | null = null

      for (const dateStr of sortedDates) {
        const date = new Date(dateStr)
        if (lastDate && (date.getTime() - lastDate.getTime()) > 3 * 24 * 60 * 60 * 1000) {
          currentRound++
        }
        for (const g of dateGroups.get(dateStr) || []) {
          gameRoundMap.set(g.id, currentRound)
        }
        lastDate = date
      }

      roundCounter = currentRound + 1
    }

    // If both leagues share the same round numbers, unify them
    // For simplicity, let's reassign rounds globally
    const allRounds = new Set(gameRoundMap.values())
    // Actually, let's just use a simpler approach: globally assign rounds based on date clusters
    gameRoundMap.clear()

    // Simpler: group all games by date, assign sequential rounds
    const dateGroups2 = new Map<string, any[]>()
    for (const g of sortedGames) {
      const dateStr = new Date(g.date_time).toISOString().split('T')[0]
      const list = dateGroups2.get(dateStr) || []
      list.push(g)
      dateGroups2.set(dateStr, list)
    }

    const sortedDates2 = [...dateGroups2.keys()].sort()
    let currentRound2 = 1
    let lastDate2: Date | null = null

    for (const dateStr of sortedDates2) {
      const date = new Date(dateStr)
      if (lastDate2 && (date.getTime() - lastDate2.getTime()) > 4 * 24 * 60 * 60 * 1000) {
        currentRound2++
      }
      for (const g of dateGroups2.get(dateStr) || []) {
        gameRoundMap.set(g.id, currentRound2)
      }
      lastDate2 = date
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
        homeErrors: g.home_errors || 0,
        awayErrors: g.away_errors || 0,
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
  } catch (error) {
    console.error('Error fetching matches:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
