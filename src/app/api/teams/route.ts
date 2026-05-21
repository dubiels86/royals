import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // Get all teams
    const { data: teams, error: teamsError } = await supabase
      .from('teams')
      .select('id, name, nickname, logo, color, stadium, league_id')
      .order('name')

    if (teamsError) throw teamsError

    // Get leagues for group names
    const leagueIds = [...new Set((teams || []).map((t: any) => t.league_id))]
    const { data: leagues } = await supabase
      .from('leagues')
      .select('id, name')
      .in('id', leagueIds)

    const leagueMap = new Map((leagues || []).map((l: any) => [l.id, l]))

    // Get player counts per team
    const { data: playerCounts } = await supabase
      .from('players')
      .select('team_id')

    const playerCountMap = new Map<string, number>()
    for (const p of playerCounts || []) {
      playerCountMap.set(p.team_id, (playerCountMap.get(p.team_id) || 0) + 1)
    }

    // Get standings
    const { data: standings } = await supabase
      .from('standings')
      .select('team_id, wins, losses, ties, runs_for, runs_against')

    const standingsMap = new Map((standings || []).map((s: any) => [s.team_id, s]))

    const result = (teams || []).map((team: any) => {
      const standing = standingsMap.get(team.id) || { wins: 0, losses: 0, ties: 0, runs_for: 0, runs_against: 0 }
      const won = standing.wins || 0
      const lost = standing.losses || 0
      const ties = standing.ties || 0
      const played = won + lost + ties
      const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0
      const league = leagueMap.get(team.league_id)

      return {
        id: team.id,
        name: team.name,
        nickname: team.nickname,
        logo: team.logo || null,
        color: team.color,
        leagueId: team.league_id,
        leagueName: league?.name || '',
        stadium: team.stadium || null,
        playerCount: playerCountMap.get(team.id) || 0,
        won,
        lost,
        ties,
        pct,
        runsFor: standing.runs_for || 0,
        runsAgainst: standing.runs_against || 0,
      }
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching teams:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
