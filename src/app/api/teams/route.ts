import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const teams = await db.team.findMany({
      include: {
        _count: { select: { players: true } },
        homeMatches: {
          where: { status: 'FINISHED' },
          select: { homeScore: true, awayScore: true, homeTeamId: true },
        },
        awayMatches: {
          where: { status: 'FINISHED' },
          select: { homeScore: true, awayScore: true, awayTeamId: true },
        },
      },
    })

    const result = teams.map(team => {
      let won = 0, drawn = 0, lost = 0
      for (const m of team.homeMatches) {
        if (m.homeScore > m.awayScore) won++
        else if (m.homeScore === m.awayScore) drawn++
        else lost++
      }
      for (const m of team.awayMatches) {
        if (m.awayScore > m.homeScore) won++
        else if (m.awayScore === m.homeScore) drawn++
        else lost++
      }
      return {
        id: team.id,
        name: team.name,
        shortName: team.shortName,
        color: team.color,
        playerCount: team._count.players,
        won,
        drawn,
        lost,
      }
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching teams:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
