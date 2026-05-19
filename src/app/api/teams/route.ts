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
      let won = 0, lost = 0, runsFor = 0, runsAgainst = 0
      for (const m of team.homeMatches) {
        runsFor += m.homeScore
        runsAgainst += m.awayScore
        if (m.homeScore > m.awayScore) won++
        else lost++
      }
      for (const m of team.awayMatches) {
        runsFor += m.awayScore
        runsAgainst += m.homeScore
        if (m.awayScore > m.homeScore) won++
        else lost++
      }
      const played = won + lost
      const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0

      return {
        id: team.id,
        name: team.name,
        shortName: team.shortName,
        color: team.color,
        playerCount: team._count.players,
        won,
        lost,
        pct,
        runsFor,
        runsAgainst,
      }
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching teams:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
