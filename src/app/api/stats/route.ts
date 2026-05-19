import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // Total goals and matches
    const finishedMatches = await db.match.findMany({
      where: { status: 'FINISHED' },
    })
    const totalMatches = await db.match.count()
    const matchesPlayed = finishedMatches.length
    const totalGoals = finishedMatches.reduce((sum, m) => sum + m.homeScore + m.awayScore, 0)
    const avgGoalsPerMatch = matchesPlayed > 0 ? (totalGoals / matchesPlayed).toFixed(2) : '0'

    // Top scorers
    const goalEvents = await db.matchEvent.findMany({
      where: { eventType: 'GOAL' },
      include: {
        player: {
          include: { team: { select: { name: true, color: true } } },
        },
      },
    })

    const scorerMap = new Map<string, { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; goals: number }>()
    for (const e of goalEvents) {
      if (!scorerMap.has(e.playerId)) {
        scorerMap.set(e.playerId, {
          id: e.player.id,
          firstName: e.player.firstName,
          lastName: e.player.lastName,
          teamName: e.player.team.name,
          teamColor: e.player.team.color,
          goals: 0,
        })
      }
      scorerMap.get(e.playerId)!.goals++
    }
    const topScorers = Array.from(scorerMap.values())
      .sort((a, b) => b.goals - a.goals)
      .slice(0, 10)

    // Top assists
    const assistEvents = await db.matchEvent.findMany({
      where: { eventType: 'ASSIST' },
      include: {
        player: {
          include: { team: { select: { name: true, color: true } } },
        },
      },
    })

    const assistMap = new Map<string, { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; assists: number }>()
    for (const e of assistEvents) {
      if (!assistMap.has(e.playerId)) {
        assistMap.set(e.playerId, {
          id: e.player.id,
          firstName: e.player.firstName,
          lastName: e.player.lastName,
          teamName: e.player.team.name,
          teamColor: e.player.team.color,
          assists: 0,
        })
      }
      assistMap.get(e.playerId)!.assists++
    }
    const topAssists = Array.from(assistMap.values())
      .sort((a, b) => b.assists - a.assists)
      .slice(0, 10)

    // Cards
    const yellowCards = await db.matchEvent.count({ where: { eventType: 'YELLOW_CARD' } })
    const redCards = await db.matchEvent.count({ where: { eventType: 'RED_CARD' } })

    // Goals by position
    const allGoalEvents = await db.matchEvent.findMany({
      where: { eventType: 'GOAL' },
      include: { player: { select: { position: true } } },
    })

    const positionMap = new Map<string, number>()
    const positionLabels: Record<string, string> = {
      GK: 'Portero',
      DEF: 'Defensa',
      MID: 'Mediocampista',
      FWD: 'Delantero',
    }
    for (const e of allGoalEvents) {
      const pos = positionLabels[e.player.position] || e.player.position
      positionMap.set(pos, (positionMap.get(pos) || 0) + 1)
    }
    const goalsByPosition = Array.from(positionMap.entries()).map(([position, goals]) => ({
      position,
      goals,
    }))

    return NextResponse.json({
      totalGoals,
      avgGoalsPerMatch: parseFloat(avgGoalsPerMatch),
      matchesPlayed,
      totalMatches,
      topScorers,
      topAssists,
      yellowCards,
      redCards,
      goalsByPosition,
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
