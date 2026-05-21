import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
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

    // Get all team stats for aggregate
    const { data: teamStatsData } = await supabase
      .from('team_stats')
      .select('*')

    const totalHR = (teamStatsData || []).reduce((sum: number, ts: any) => sum + (ts.home_runs || 0), 0)
    const totalStrikeouts = (teamStatsData || []).reduce((sum: number, ts: any) => sum + (ts.strikeouts || 0), 0)
    const totalWalks = (teamStatsData || []).reduce((sum: number, ts: any) => sum + (ts.walks || 0), 0)

    const teamStatsMap = new Map((teamStatsData || []).map((ts: any) => [ts.team_id, ts]))

    // Try to get real stats from match_events
    const realStatsMap = await computeRealPlayerStats()

    // Get all players with team info
    const { data: batters } = await supabase
      .from('players')
      .select('id, first_name, last_name, number, position, team_id')
      .neq('position', 'P')

    const { data: pitchers } = await supabase
      .from('players')
      .select('id, first_name, last_name, number, position, team_id')
      .eq('position', 'P')

    // Get team info
    const allTeamIds = [...new Set([
      ...(batters || []).map((p: any) => p.team_id),
      ...(pitchers || []).map((p: any) => p.team_id),
    ])]
    const { data: teams } = await supabase
      .from('teams')
      .select('id, name, nickname, color')
      .in('id', allTeamIds)

    const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

    // Group batters by team (for synthetic fallback)
    const battersByTeam = new Map<string, any[]>()
    for (const b of batters || []) {
      const list = battersByTeam.get(b.team_id) || []
      list.push(b)
      battersByTeam.set(b.team_id, list)
    }

    const pitchersByTeam = new Map<string, any[]>()
    for (const p of pitchers || []) {
      const list = pitchersByTeam.get(p.team_id) || []
      list.push(p)
      pitchersByTeam.set(p.team_id, list)
    }

    // Generate batter stats (use real data when available, synthetic otherwise)
    const batterStats: any[] = []
    for (const [teamId, teamBatters] of battersByTeam) {
      const ts = teamStatsMap.get(teamId) || {}
      const teamInfo = teamMap.get(teamId) || {}

      const teamBattingAvg = parseFloat(ts.batting_average) || 0.250
      const teamHR = ts.home_runs || 0
      const teamRBI = ts.rbi || 0
      const teamSB = ts.stolen_bases || 0

      teamBatters.forEach((b: any, i: number) => {
        const realStats = realStatsMap.get(b.id)

        if (realStats?.hasRealStats && realStats.batterStats) {
          // Use real stats from match_events
          const bs = realStats.batterStats
          batterStats.push({
            id: b.id,
            firstName: b.first_name,
            lastName: b.last_name,
            number: b.number || 0,
            position: b.position,
            teamId: b.team_id,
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
        } else {
          // Fallback to synthetic stats
          const seed = hashCode(b.id)
          const variation = 0.5 + (Math.abs(seed) % 100) / 100
          const weight = (teamBatters.length - i) / (teamBatters.length * (teamBatters.length + 1) / 2)

          const hr = Math.max(0, Math.round(teamHR * weight * variation))
          const rbi = Math.max(0, Math.round(teamRBI * weight * variation))
          const avg = Math.min(0.450, Math.max(0.150, teamBattingAvg * (0.7 + variation * 0.6)))
          const sb = Math.max(0, Math.round(teamSB * weight * variation))
          const ab = Math.round(80 + (Math.abs(seed) % 120))
          const hits = Math.round(avg * ab)
          const walks = Math.max(0, Math.round(ab * 0.08 * variation))
          const strikeouts = Math.max(0, Math.round(ab * 0.18 * variation))

          batterStats.push({
            id: b.id,
            firstName: b.first_name,
            lastName: b.last_name,
            number: b.number || 0,
            position: b.position,
            teamId: b.team_id,
            teamName: teamInfo.name || '',
            teamShortName: teamInfo.nickname || '',
            teamColor: teamInfo.color || '#666',
            atBats: ab,
            hits,
            homeRuns: hr,
            rbi,
            walks,
            strikeouts,
            stolenBases: sb,
            avg: parseFloat(avg.toFixed(3)),
            isReal: false,
          })
        }
      })
    }

    // Generate pitcher stats
    const pitcherStats: any[] = []
    for (const [teamId, teamPitchers] of pitchersByTeam) {
      const ts = teamStatsMap.get(teamId) || {}
      const teamInfo = teamMap.get(teamId) || {}

      const teamERA = parseFloat(ts.era) || 4.50
      const teamK = ts.strikeouts || 0
      const teamSV = ts.saves || 0

      teamPitchers.forEach((p: any, i: number) => {
        const realStats = realStatsMap.get(p.id)

        if (realStats?.hasRealStats && realStats.pitcherStats) {
          // Use real stats from match_events
          const ps = realStats.pitcherStats
          pitcherStats.push({
            id: p.id,
            firstName: p.first_name,
            lastName: p.last_name,
            number: p.number || 0,
            position: p.position,
            teamId: p.team_id,
            teamName: teamInfo.name || '',
            teamShortName: teamInfo.nickname || '',
            teamColor: teamInfo.color || '#666',
            era: ps.era,
            pitcherStrikeouts: ps.strikeouts,
            saves: ps.saves,
            isReal: true,
          })
        } else {
          // Fallback to synthetic stats
          const seed = hashCode(p.id)
          const variation = 0.5 + (Math.abs(seed) % 100) / 100
          const weight = (teamPitchers.length - i) / (teamPitchers.length * (teamPitchers.length + 1) / 2)

          const k = Math.max(0, Math.round(teamK * weight * variation))
          const sv = Math.max(0, Math.round(teamSV * weight * variation * 0.5))
          const era = Math.min(8.0, Math.max(0.5, teamERA * (0.6 + variation * 0.8)))

          pitcherStats.push({
            id: p.id,
            firstName: p.first_name,
            lastName: p.last_name,
            number: p.number || 0,
            position: p.position,
            teamId: p.team_id,
            teamName: teamInfo.name || '',
            teamShortName: teamInfo.nickname || '',
            teamColor: teamInfo.color || '#666',
            era: parseFloat(era.toFixed(2)),
            pitcherStrikeouts: k,
            saves: sv,
            isReal: false,
          })
        }
      })
    }

    // Top batting AVG (prioritize players with real stats, then synthetic)
    const topBattingAvg = batterStats
      .filter(b => b.atBats >= 10 || b.isReal)
      .sort((a, b) => {
        // Real stats first, then by AVG
        if (a.isReal && !b.isReal) return -1
        if (!a.isReal && b.isReal) return 1
        return b.avg - a.avg
      })
      .slice(0, 15)

    // Top HR
    const topHR = [...batterStats]
      .sort((a, b) => {
        if (a.isReal && !b.isReal) return -1
        if (!a.isReal && b.isReal) return 1
        return b.homeRuns - a.homeRuns
      })
      .slice(0, 15)

    // Top RBI
    const topRBI = [...batterStats]
      .sort((a, b) => {
        if (a.isReal && !b.isReal) return -1
        if (!a.isReal && b.isReal) return 1
        return b.rbi - a.rbi
      })
      .slice(0, 15)

    // Top SB
    const topSB = [...batterStats]
      .sort((a, b) => b.stolenBases - a.stolenBases)
      .slice(0, 10)

    // Top ERA (prioritize real stats)
    const topERA = pitcherStats
      .filter(p => p.isReal || true) // Show all for now
      .sort((a, b) => {
        if (a.isReal && !b.isReal) return -1
        if (!a.isReal && b.isReal) return 1
        return a.era - b.era
      })
      .slice(0, 10)

    // Top strikeouts
    const topStrikeouts = [...pitcherStats]
      .sort((a, b) => {
        if (a.isReal && !b.isReal) return -1
        if (!a.isReal && b.isReal) return 1
        return b.pitcherStrikeouts - a.pitcherStrikeouts
      })
      .slice(0, 10)

    // Top saves
    const topSaves = [...pitcherStats]
      .sort((a, b) => b.saves - a.saves)
      .slice(0, 10)

    // Runs by position (from real batter stats when available)
    const positionRunMap = new Map<string, number>()
    for (const b of batterStats) {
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
