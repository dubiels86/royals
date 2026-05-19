import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const team = await db.team.findUnique({
      where: { id },
      include: {
        players: {
          orderBy: [{ position: 'asc' }, { number: 'asc' }],
        },
        homeMatches: {
          where: { status: 'FINISHED' },
          include: {
            awayTeam: { select: { id: true, name: true, shortName: true, color: true } },
          },
          orderBy: { date: 'desc' },
          take: 5,
        },
        awayMatches: {
          where: { status: 'FINISHED' },
          include: {
            homeTeam: { select: { id: true, name: true, shortName: true, color: true } },
          },
          orderBy: { date: 'desc' },
          take: 5,
        },
      },
    })

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Calculate stats
    let won = 0, drawn = 0, lost = 0, goalsFor = 0, goalsAgainst = 0, cleanSheets = 0
    const allFinishedHome = await db.match.findMany({
      where: { homeTeamId: id, status: 'FINISHED' },
    })
    const allFinishedAway = await db.match.findMany({
      where: { awayTeamId: id, status: 'FINISHED' },
    })

    for (const m of allFinishedHome) {
      goalsFor += m.homeScore
      goalsAgainst += m.awayScore
      if (m.homeScore > m.awayScore) won++
      else if (m.homeScore === m.awayScore) drawn++
      else lost++
      if (m.awayScore === 0) cleanSheets++
    }
    for (const m of allFinishedAway) {
      goalsFor += m.awayScore
      goalsAgainst += m.homeScore
      if (m.awayScore > m.homeScore) won++
      else if (m.awayScore === m.homeScore) drawn++
      else lost++
      if (m.homeScore === 0) cleanSheets++
    }

    // Recent results
    const recentResults = [...team.homeMatches, ...team.awayMatches]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5)
      .map(m => {
        const isHome = 'awayTeamId' in m && m.homeTeamId === id
        if (isHome) {
          return {
            opponent: m.awayTeam.name,
            opponentColor: m.awayTeam.color,
            homeScore: m.homeScore,
            awayScore: m.awayScore,
            isHome: true,
          }
        } else {
          return {
            opponent: m.homeTeam.name,
            opponentColor: m.homeTeam.color,
            homeScore: m.homeScore,
            awayScore: m.awayScore,
            isHome: false,
          }
        }
      })

    return NextResponse.json({
      id: team.id,
      name: team.name,
      shortName: team.shortName,
      color: team.color,
      players: team.players,
      recentResults,
      stats: {
        played: won + drawn + lost,
        won,
        drawn,
        lost,
        goalsFor,
        goalsAgainst,
        cleanSheets,
      },
    })
  } catch (error) {
    console.error('Error fetching team detail:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
