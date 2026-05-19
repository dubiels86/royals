import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const search = searchParams.get('search')
    const position = searchParams.get('position')

    const where: any = {}
    if (position && position !== 'Todos') {
      const positionMap: Record<string, string> = {
        Portero: 'GK',
        Defensa: 'DEF',
        Mediocampista: 'MID',
        Delantero: 'FWD',
      }
      where.position = positionMap[position] || position
    }
    if (search) {
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
      ]
    }

    const players = await db.player.findMany({
      where,
      include: {
        team: { select: { id: true, name: true, color: true } },
        matchEvents: true,
      },
      orderBy: [{ lastName: 'asc' }],
    })

    const result = players.map(player => {
      const goals = player.matchEvents.filter(e => e.eventType === 'GOAL').length
      const assists = player.matchEvents.filter(e => e.eventType === 'ASSIST').length
      const yellowCards = player.matchEvents.filter(e => e.eventType === 'YELLOW_CARD').length
      const redCards = player.matchEvents.filter(e => e.eventType === 'RED_CARD').length

      // Approximate matches played
      const matchIds = new Set(player.matchEvents.map(e => e.matchId))
      const matchesPlayed = matchIds.size

      return {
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
      }
    })

    // Sort by goals desc by default
    result.sort((a, b) => b.goals - a.goals)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching players:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
