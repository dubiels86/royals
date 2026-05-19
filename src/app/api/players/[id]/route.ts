import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const player = await db.player.findUnique({
      where: { id },
      include: {
        team: { select: { id: true, name: true, color: true } },
        matchEvents: {
          include: {
            match: {
              include: {
                homeTeam: { select: { id: true, name: true, shortName: true, color: true } },
                awayTeam: { select: { id: true, name: true, shortName: true, color: true } },
              },
            },
          },
        },
      },
    })

    if (!player) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 })
    }

    const goals = player.matchEvents.filter(e => e.eventType === 'GOAL').length
    const assists = player.matchEvents.filter(e => e.eventType === 'ASSIST').length
    const yellowCards = player.matchEvents.filter(e => e.eventType === 'YELLOW_CARD').length
    const redCards = player.matchEvents.filter(e => e.eventType === 'RED_CARD').length

    const matchIds = new Set(player.matchEvents.map(e => e.matchId))
    const matchesPlayed = matchIds.size

    // Build recent matches
    const matchMap = new Map<string, {
      matchId: string
      opponent: string
      opponentColor: string
      isHome: boolean
      goals: number
      assists: number
      yellowCards: number
      redCards: number
    }>()

    for (const event of player.matchEvents) {
      const m = event.match
      const isHome = m.homeTeamId === player.teamId
      const opponent = isHome ? m.awayTeam : m.homeTeam
      const opponentColor = opponent.color
      const key = m.id

      if (!matchMap.has(key)) {
        matchMap.set(key, {
          matchId: m.id,
          opponent: opponent.name,
          opponentColor,
          isHome,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
        })
      }
      const entry = matchMap.get(key)!
      if (event.eventType === 'GOAL') entry.goals++
      else if (event.eventType === 'ASSIST') entry.assists++
      else if (event.eventType === 'YELLOW_CARD') entry.yellowCards++
      else if (event.eventType === 'RED_CARD') entry.redCards++
    }

    const recentMatches = Array.from(matchMap.values())

    return NextResponse.json({
      id: player.id,
      firstName: player.firstName,
      lastName: player.lastName,
      number: player.number,
      position: player.position,
      nationality: player.nationality,
      birthDate: player.birthDate?.toISOString() ?? null,
      photo: player.photo,
      teamName: player.team.name,
      teamColor: player.team.color,
      teamId: player.team.id,
      goals,
      assists,
      yellowCards,
      redCards,
      matchesPlayed,
      recentMatches,
    })
  } catch (error) {
    console.error('Error fetching player detail:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
