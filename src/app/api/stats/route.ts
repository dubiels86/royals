import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { computeRealPlayerStats } from '@/lib/stats-computer'

export async function GET() {
  try {
    // Get finished games for league totals
    const { data: finishedGames, error: gamesError } = await supabase
      .from('games')
      .select('home_score, away_score, home_hits, away_hits, status')
      .eq('status', 'finished')

    if (gamesError) throw gamesError

    const { count: totalMatches } = await supabase
      .from('games')
      .select('*', { count: 'exact', head: true })

    const matchesPlayed = finishedGames?.length || 0
    const totalRuns = (finishedGames || []).reduce((sum: number, m: any) => sum + (m.home_score || 0) + (m.away_score || 0), 0)
    const totalHits = (finishedGames || []).reduce((sum: number, m: any) => sum + (m.home_hits || 0) + (m.away_hits || 0), 0)
    const avgRunsPerGame = matchesPlayed > 0 ? totalRuns / matchesPlayed : 0
    const avgHitsPerGame = matchesPlayed > 0 ? totalHits / matchesPlayed : 0

    // Get real stats from match_events ONLY
    const realStatsMap = await computeRealPlayerStats()

    // Get all players with team info
    const { data: players } = await supabase
      .from('players')
      .select('id, first_name, last_name, number, position, team_id')

    const allBatterStats: any[] = []
    const allPitcherStats: any[] = []

    if (players && players.length > 0) {
      const playerTeamIds = [...new Set(players.map((p: any) => p.team_id))]
      const { data: teams } = await supabase
        .from('teams')
        .select('id, name, nickname, color')
        .in('id', playerTeamIds)

      const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

      for (const player of players) {
        const realStats = realStatsMap.get(player.id)
        if (!realStats?.hasRealStats) continue // Only include players with real stats

        const teamInfo = teamMap.get(player.team_id) || {}
        const isPitcher = player.position === 'P'

        if (!isPitcher && realStats.batterStats) {
          const bs = realStats.batterStats
          allBatterStats.push({
            id: player.id,
            firstName: player.first_name,
            lastName: player.last_name,
            number: player.number || 0,
            position: player.position,
            teamId: player.team_id,
            teamName: teamInfo.name || '',
            teamShortName: teamInfo.nickname || '',
            teamColor: teamInfo.color || '#666',
            atBats: bs.atBats,
            hits: bs.hits,
            homeRuns: bs.homeRuns,
            rbi: bs.rbi,
            walks: bs.walks,
            strikeouts: bs.strikeouts,
            stolenBases: bs.stolenBases,
            avg: bs.avg,
            isReal: true,
          })
        }

        if (isPitcher && realStats.pitcherStats) {
          const ps = realStats.pitcherStats
          allPitcherStats.push({
            id: player.id,
            firstName: player.first_name,
            lastName: player.last_name,
            number: player.number || 0,
            position: player.position,
            teamId: player.team_id,
            teamName: teamInfo.name || '',
            teamShortName: teamInfo.nickname || '',
            teamColor: teamInfo.color || '#666',
            era: ps.era,
            pitcherStrikeouts: ps.strikeouts,
            saves: ps.saves,
            isReal: true,
          })
        }
      }
    }

    // Aggregate totals from real stats
    const totalHR = allBatterStats.reduce((sum, b) => sum + b.homeRuns, 0)
    const totalStrikeouts = allPitcherStats.reduce((sum, p) => sum + p.pitcherStrikeouts, 0)
    const totalWalks = allBatterStats.reduce((sum, b) => sum + b.walks, 0)

    // Top batting AVG
    const topBattingAvg = allBatterStats
      .filter(b => b.atBats >= 10)
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 15)

    // Top HR
    const topHR = [...allBatterStats]
      .sort((a, b) => b.homeRuns - a.homeRuns)
      .slice(0, 15)

    // Top RBI
    const topRBI = [...allBatterStats]
      .sort((a, b) => b.rbi - a.rbi)
      .slice(0, 15)

    // Top SB
    const topSB = [...allBatterStats]
      .sort((a, b) => b.stolenBases - a.stolenBases)
      .slice(0, 10)

    // Top ERA
    const topERA = allPitcherStats
      .sort((a, b) => a.era - b.era)
      .slice(0, 10)

    // Top strikeouts
    const topStrikeouts = [...allPitcherStats]
      .sort((a, b) => b.pitcherStrikeouts - a.pitcherStrikeouts)
      .slice(0, 10)

    // Top saves
    const topSaves = [...allPitcherStats]
      .sort((a, b) => b.saves - a.saves)
      .slice(0, 10)

    // Runs by position (from real batter stats only)
    const positionRunMap = new Map<string, number>()
    for (const b of allBatterStats) {
      positionRunMap.set(b.position, (positionRunMap.get(b.position) || 0) + b.rbi)
    }
    const runsByPosition = Array.from(positionRunMap.entries())
      .map(([position, runs]) => ({ position, runs }))
      .sort((a, b) => b.runs - a.runs)

    // Home vs Away
    let homeWins = 0, awayWins = 0
    for (const m of finishedGames || []) {
      if (m.home_score > m.away_score) homeWins++
      else if (m.away_score > m.home_score) awayWins++
    }
    const homeWinPct = matchesPlayed > 0 ? homeWins / matchesPlayed : 0
    const awayWinPct = matchesPlayed > 0 ? awayWins / matchesPlayed : 0

    return NextResponse.json({
      totalRuns,
      totalHits,
      totalHR,
      totalStrikeouts,
      totalWalks,
      avgRunsPerGame: parseFloat(avgRunsPerGame.toFixed(2)),
      avgHitsPerGame: parseFloat(avgHitsPerGame.toFixed(2)),
      matchesPlayed,
      totalMatches: totalMatches || 0,
      topBattingAvg,
      topHR,
      topRBI,
      topSB,
      topERA,
      topStrikeouts,
      topSaves,
      runsByPosition,
      homeWinPct: parseFloat(homeWinPct.toFixed(3)),
      awayWinPct: parseFloat(awayWinPct.toFixed(3)),
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
