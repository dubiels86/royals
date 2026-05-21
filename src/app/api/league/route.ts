import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { computeRealPlayerStats } from '@/lib/stats-computer'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const groupParam = searchParams.get('group')

    // Get all leagues (groups)
    const { data: leagues, error: leaguesError } = await supabase
      .from('leagues')
      .select('id, name')
      .order('name')

    if (leaguesError) throw leaguesError

    // Determine which league to show standings for
    const targetLeagueId = groupParam || leagues?.[0]?.id || ''
    const targetLeague = leagues?.find((l: any) => l.id === targetLeagueId) || leagues?.[0]

    // Get standings for the target league with team info
    const { data: standings, error: standingsError } = await supabase
      .from('standings')
      .select('id, wins, losses, ties, runs_for, runs_against, streak, last10, season, team_id, league_id')
      .eq('league_id', targetLeague?.id || '')

    if (standingsError) throw standingsError

    // Get team details for the standings
    const teamIds = (standings || []).map((s: any) => s.team_id)
    const { data: teams } = await supabase
      .from('teams')
      .select('id, name, nickname, logo, color')
      .in('id', teamIds)

    const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

    // Calculate standings with PCT and GB
    const standingsData = (standings || [])
      .map((s: any) => {
        const team = teamMap.get(s.team_id) || {}
        const won = s.wins || 0
        const lost = s.losses || 0
        const ties = s.ties || 0
        const played = won + lost + ties
        const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0
        const runsFor = s.runs_for || 0
        const runsAgainst = s.runs_against || 0
        const runDiff = runsFor - runsAgainst

        return {
          id: team.id || s.team_id,
          name: team.name || '',
          nickname: team.nickname || '',
          logo: team.logo || null,
          color: team.color || '#666',
          played,
          won,
          lost,
          ties,
          pct,
          runsFor,
          runsAgainst,
          runDiff,
          gamesBehind: 0,
          streak: s.streak || '-',
          last10: s.last10 || '-',
          classification: '' as string,
        }
      })
      .sort((a: any, b: any) => b.pct - a.pct || b.runDiff - a.runDiff || b.runsFor - a.runsFor)

    // Calculate Games Behind
    const leaderWins = standingsData[0]?.won || 0
    const leaderLosses = standingsData[0]?.lost || 0
    for (const team of standingsData) {
      team.gamesBehind = parseFloat(((leaderWins - team.won + (team.lost - leaderLosses)) / 2).toFixed(1))
    }

    // Classification rules: 1st-2nd classify directly, 3rd-6th wildcard
    standingsData.forEach((team: any, index: number) => {
      const pos = index + 1
      if (pos <= 2) {
        team.classification = 'clasifica'
      } else if (pos <= 6) {
        team.classification = 'comodin'
      } else {
        team.classification = ''
      }
    })

    // Get real stats from match_events for player leaders
    const realStatsMap = await computeRealPlayerStats()

    // Build leader lists ONLY from real match_events data
    const allBatters: any[] = []
    const allPitchers: any[] = []

    // Get all players with team info
    const { data: players } = await supabase
      .from('players')
      .select('id, first_name, last_name, number, position, team_id')

    if (players && players.length > 0) {
      const playerTeamIds = [...new Set(players.map((p: any) => p.team_id))]
      const { data: playerTeams } = await supabase
        .from('teams')
        .select('id, name, nickname, color')
        .in('id', playerTeamIds)

      const playerTeamMap = new Map((playerTeams || []).map((t: any) => [t.id, t]))

      for (const player of players) {
        const realStats = realStatsMap.get(player.id)
        if (!realStats?.hasRealStats) continue // Skip players without real stats

        const teamInfo = playerTeamMap.get(player.team_id) || {}
        const isPitcher = player.position === 'P'

        if (!isPitcher && realStats.batterStats) {
          const bs = realStats.batterStats
          allBatters.push({
            id: player.id,
            firstName: player.first_name,
            lastName: player.last_name,
            number: player.number || 0,
            position: player.position,
            teamName: teamInfo.name || '',
            teamNickname: teamInfo.nickname || '',
            teamColor: teamInfo.color || '#666',
            homeRuns: bs.homeRuns,
            rbi: bs.rbi,
            avg: bs.avg,
            stolenBases: bs.stolenBases,
          })
        }

        if (isPitcher && realStats.pitcherStats) {
          const ps = realStats.pitcherStats
          allPitchers.push({
            id: player.id,
            firstName: player.first_name,
            lastName: player.last_name,
            number: player.number || 0,
            position: player.position,
            teamName: teamInfo.name || '',
            teamNickname: teamInfo.nickname || '',
            teamColor: teamInfo.color || '#666',
            era: ps.era,
            strikeouts: ps.strikeouts,
            saves: ps.saves,
          })
        }
      }
    }

    const topHR = allBatters
      .sort((a, b) => b.homeRuns - a.homeRuns || b.rbi - a.rbi)
      .slice(0, 10)

    const topRBI = allBatters
      .sort((a, b) => b.rbi - a.rbi || b.homeRuns - a.homeRuns)
      .slice(0, 10)

    return NextResponse.json({
      groups: leagues?.map((l: any) => ({ id: l.id, name: l.name })) || [],
      standings: standingsData,
      topHR,
      topRBI,
    })
  } catch (error) {
    console.error('Error fetching league:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
