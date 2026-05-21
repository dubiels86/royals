import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

function hashCode(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  return hash
}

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

    // Get team_stats for generating player-level leaders
    const { data: teamStats } = await supabase
      .from('team_stats')
      .select('home_runs, rbi, batting_average, stolen_bases, era, strikeouts, saves, team_id')

    const teamStatsMap = new Map((teamStats || []).map((ts: any) => [ts.team_id, ts]))

    // Get all non-pitcher players with team info
    const { data: batters } = await supabase
      .from('players')
      .select('id, first_name, last_name, number, position, team_id')
      .neq('position', 'P')

    // Get team info for batters
    const batterTeamIds = [...new Set((batters || []).map((b: any) => b.team_id))]
    const { data: batterTeams } = await supabase
      .from('teams')
      .select('id, name, nickname, color')
      .in('id', batterTeamIds)

    const batterTeamMap = new Map((batterTeams || []).map((t: any) => [t.id, t]))

    // Group batters by team for stat distribution
    const battersByTeam = new Map<string, any[]>()
    for (const b of batters || []) {
      const list = battersByTeam.get(b.team_id) || []
      list.push(b)
      battersByTeam.set(b.team_id, list)
    }

    const allHitters: any[] = []

    for (const [teamId, teamBatters] of battersByTeam) {
      const ts = teamStatsMap.get(teamId)
      const teamInfo = batterTeamMap.get(teamId) || {}
      if (!ts) continue

      const teamHR = ts.home_runs || 0
      const teamRBI = ts.rbi || 0
      const teamAVG = parseFloat(ts.batting_average) || 0
      const teamSB = ts.stolen_bases || 0

      teamBatters.forEach((b: any, i: number) => {
        const seed = hashCode(b.id)
        const variation = 0.5 + (Math.abs(seed) % 100) / 100
        const weight = (teamBatters.length - i) / (teamBatters.length * (teamBatters.length + 1) / 2)

        const hr = Math.max(0, Math.round(teamHR * weight * variation))
        const rbi = Math.max(0, Math.round(teamRBI * weight * variation))
        const avg = Math.min(0.450, Math.max(0.150, teamAVG * (0.7 + variation * 0.6)))
        const sb = Math.max(0, Math.round(teamSB * weight * variation))

        allHitters.push({
          id: b.id,
          firstName: b.first_name,
          lastName: b.last_name,
          number: b.number || 0,
          position: b.position,
          teamName: teamInfo.name || '',
          teamNickname: teamInfo.nickname || '',
          teamColor: teamInfo.color || '#666',
          homeRuns: hr,
          rbi,
          avg: parseFloat(avg.toFixed(3)),
          stolenBases: sb,
        })
      })
    }

    const topHR = allHitters
      .sort((a, b) => b.homeRuns - a.homeRuns || b.rbi - a.rbi)
      .slice(0, 10)

    const topRBI = allHitters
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
