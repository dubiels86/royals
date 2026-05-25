import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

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

    // Classification rules
    standingsData.forEach((team: any, index: number) => {
      const pos = index + 1
      if (pos <= 2) team.classification = 'clasifica'
      else if (pos <= 6) team.classification = 'comodin'
      else team.classification = ''
    })

    // Get top HR/RBI from match_events (lightweight query)
    let topHR: any[] = []
    let topRBI: any[] = []

    try {
      // Get all player IDs with event types HR or RBI
      const { data: hrEvents } = await supabase
        .from('match_events')
        .select('player_id, event_type, value')
        .in('event_type', ['HR', 'RBI', 'AB'])

      if (hrEvents && hrEvents.length > 0) {
        // Aggregate by player
        const playerAgg = new Map<string, { hr: number; rbi: number; ab: number }>()
        for (const e of hrEvents) {
          if (!playerAgg.has(e.player_id)) {
            playerAgg.set(e.player_id, { hr: 0, rbi: 0, ab: 0 })
          }
          const agg = playerAgg.get(e.player_id)!
          if (e.event_type === 'HR') agg.hr += e.value || 1
          if (e.event_type === 'RBI') agg.rbi += e.value || 1
          if (e.event_type === 'AB') agg.ab += e.value || 1
        }

        // Get player info for top performers
        const topPlayerIds = [...playerAgg.entries()]
          .filter(([_, v]) => v.hr > 0 || v.rbi > 0)
          .sort((a, b) => b[1].hr - a[1].hr)
          .slice(0, 20)
          .map(([id]) => id)

        if (topPlayerIds.length > 0) {
          const { data: topPlayers } = await supabase
            .from('players')
            .select('id, first_name, last_name, number, position, team_id, teams(id, name, nickname, color)')
            .in('id', topPlayerIds)
            .neq('position', 'P')

          if (topPlayers) {
            const playerMap = new Map((topPlayers as any[]).map((p: any) => [p.id, p]))
            
            const battersWithStats = topPlayerIds
              .map(pid => {
                const p = playerMap.get(pid)
                const agg = playerAgg.get(pid)!
                if (!p) return null
                return {
                  id: p.id, firstName: p.first_name, lastName: p.last_name,
                  number: p.number || 0, position: p.position,
                  teamName: p.teams?.name || '', teamNickname: p.teams?.nickname || '',
                  teamColor: p.teams?.color || '#666',
                  homeRuns: agg.hr, rbi: agg.rbi,
                  avg: agg.ab > 0 ? 0 : 0, // We don't have full avg data here
                }
              })
              .filter(Boolean) as any[]

            topHR = battersWithStats.sort((a, b) => b.homeRuns - a.homeRuns).slice(0, 10)
            topRBI = [...battersWithStats].sort((a, b) => b.rbi - a.rbi).slice(0, 10)
          }
        }
      }
    } catch {
      // match_events might not be accessible
    }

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
