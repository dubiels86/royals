import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const roundParam = searchParams.get('round')

    const where: any = {}
    if (roundParam) {
      where.round = parseInt(roundParam)
    }

    const matches = await db.match.findMany({
      where,
      include: {
        homeTeam: { select: { id: true, name: true, shortName: true, color: true } },
        awayTeam: { select: { id: true, name: true, shortName: true, color: true } },
        events: {
          include: {
            player: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: { minute: 'asc' },
        },
      },
      orderBy: [{ round: 'asc' }, { date: 'asc' }],
    })

    const result = matches.map(m => ({
      id: m.id,
      round: m.round,
      date: m.date.toISOString(),
      status: m.status,
      homeScore: m.homeScore,
      awayScore: m.awayScore,
      homeTeam: m.homeTeam,
      awayTeam: m.awayTeam,
      events: m.events.map(e => ({
        id: e.id,
        eventType: e.eventType,
        minute: e.minute,
        player: e.player,
        teamId: e.player.teamId,
      })),
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching matches:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
