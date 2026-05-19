import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const league = await db.league.findFirst()
    if (!league) {
      return NextResponse.json({ error: 'No league found' }, { status: 404 })
    }

    const teams = await db.team.findMany({
      where: { leagueId: league.id },
      include: {
        homeMatches: {
          where: { status: 'FINISHED' },
          select: { homeScore: true, awayScore: true, homeTeamId: true, awayTeamId: true },
        },
        awayMatches: {
          where: { status: 'FINISHED' },
          select: { homeScore: true, awayScore: true, homeTeamId: true, awayTeamId: true },
        },
      },
    })

    const standings = teams.map(team => {
      let won = 0, drawn = 0, lost = 0, goalsFor = 0, goalsAgainst = 0

      for (const m of team.homeMatches) {
        goalsFor += m.homeScore
        goalsAgainst += m.awayScore
        if (m.homeScore > m.awayScore) won++
        else if (m.homeScore === m.awayScore) drawn++
        else lost++
      }
      for (const m of team.awayMatches) {
        goalsFor += m.awayScore
        goalsAgainst += m.homeScore
        if (m.awayScore > m.homeScore) won++
        else if (m.awayScore === m.homeScore) drawn++
        else lost++
      }

      return {
        id: team.id,
        name: team.name,
        shortName: team.shortName,
        color: team.color,
        played: won + drawn + lost,
        won,
        drawn,
        lost,
        goalsFor,
        goalsAgainst,
        goalDiff: goalsFor - goalsAgainst,
        points: won * 3 + drawn,
      }
    }).sort((a, b) => b.points - a.points || b.goalDiff - a.goalDiff || b.goalsFor - a.goalsFor)

    // Top scorers
    const goalEvents = await db.matchEvent.findMany({
      where: { eventType: 'GOAL' },
      include: {
        player: {
          include: { team: { select: { name: true, color: true } } },
        },
      },
    })

    const assistEvents = await db.matchEvent.findMany({
      where: { eventType: 'ASSIST' },
      include: {
        player: {
          include: { team: { select: { name: true, color: true } } },
        },
      },
    })

    const scorerMap = new Map<string, { id: string; firstName: string; lastName: string; number: number; position: string; teamName: string; teamColor: string; goals: number; assists: number }>()

    for (const e of goalEvents) {
      const key = e.playerId
      if (!scorerMap.has(key)) {
        scorerMap.set(key, {
          id: e.player.id,
          firstName: e.player.firstName,
          lastName: e.player.lastName,
          number: e.player.number,
          position: e.player.position,
          teamName: e.player.team.name,
          teamColor: e.player.team.color,
          goals: 0,
          assists: 0,
        })
      }
      scorerMap.get(key)!.goals++
    }

    for (const e of assistEvents) {
      const key = e.playerId
      if (!scorerMap.has(key)) {
        scorerMap.set(key, {
          id: e.player.id,
          firstName: e.player.firstName,
          lastName: e.player.lastName,
          number: e.player.number,
          position: e.player.position,
          teamName: e.player.team.name,
          teamColor: e.player.team.color,
          goals: 0,
          assists: 0,
        })
      }
      scorerMap.get(key)!.assists++
    }

    const topScorers = Array.from(scorerMap.values())
      .sort((a, b) => b.goals - a.goals)
      .slice(0, 10)

    return NextResponse.json({
      league: { id: league.id, name: league.name, season: league.season },
      standings,
      topScorers,
    })
  } catch (error) {
    console.error('Error fetching league:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
