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
    let won = 0, lost = 0, runsFor = 0, runsAgainst = 0
    const allFinishedHome = await db.match.findMany({
      where: { homeTeamId: id, status: 'FINISHED' },
    })
    const allFinishedAway = await db.match.findMany({
      where: { awayTeamId: id, status: 'FINISHED' },
    })

    for (const m of allFinishedHome) {
      runsFor += m.homeScore
      runsAgainst += m.awayScore
      if (m.homeScore > m.awayScore) won++
      else lost++
    }
    for (const m of allFinishedAway) {
      runsFor += m.awayScore
      runsAgainst += m.homeScore
      if (m.awayScore > m.homeScore) won++
      else lost++
    }

    const played = won + lost
    const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0

    // Team HR and RBI from events
    const playerIds = team.players.map(p => p.id)
    const teamHREvents = await db.matchEvent.count({
      where: { playerId: { in: playerIds }, eventType: 'HOME_RUN' },
    })
    const teamRBIEvents = await db.matchEvent.count({
      where: { playerId: { in: playerIds }, eventType: 'RBI' },
    })

    // Recent results with R-H-E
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
            homeHits: m.homeHits,
            awayHits: m.awayHits,
            homeErrors: m.homeErrors,
            awayErrors: m.awayErrors,
            isHome: true,
          }
        } else {
          return {
            opponent: m.homeTeam.name,
            opponentColor: m.homeTeam.color,
            homeScore: m.homeScore,
            awayScore: m.awayScore,
            homeHits: m.homeHits,
            awayHits: m.awayHits,
            homeErrors: m.homeErrors,
            awayErrors: m.awayErrors,
            isHome: false,
          }
        }
      })

    // Players with stats — single query to avoid N+1
    const allEvents = await db.matchEvent.findMany({
      where: { playerId: { in: playerIds } },
    })

    // Group events by playerId
    const eventsByPlayer = new Map<string, typeof allEvents>()
    for (const event of allEvents) {
      const list = eventsByPlayer.get(event.playerId) || []
      list.push(event)
      eventsByPlayer.set(event.playerId, list)
    }

    const playersWithStats = team.players.map((player) => {
      const events = eventsByPlayer.get(player.id) || []

      const hits = events.filter(e => e.eventType === 'HIT').length
      const doubles = events.filter(e => e.eventType === 'DOUBLE').length
      const triples = events.filter(e => e.eventType === 'TRIPLE').length
      const homeRuns = events.filter(e => e.eventType === 'HOME_RUN').length
      const rbi = events.filter(e => e.eventType === 'RBI').length
      const strikeouts = events.filter(e => e.eventType === 'STRIKEOUT').length
      const walks = events.filter(e => e.eventType === 'WALK').length
      const stolenBases = events.filter(e => e.eventType === 'STOLEN_BASE').length
      const completeGames = events.filter(e => e.eventType === 'COMPLETE_GAME').length
      const shutouts = events.filter(e => e.eventType === 'SHUTOUT').length
      const saves = events.filter(e => e.eventType === 'SAVE').length

      const isPitcher = player.position === 'P'
      const pitcherStrikeouts = isPitcher ? strikeouts : 0

      const totalHits = hits + doubles + triples + homeRuns
      const estimatedAB = Math.max(totalHits * 3, 1)
      const avg = parseFloat((totalHits / estimatedAB).toFixed(3))

      const totalBases = hits + (doubles * 2) + (triples * 3) + (homeRuns * 4)
      const slg = parseFloat((totalBases / estimatedAB).toFixed(3))
      const obp = parseFloat(((totalHits + walks) / (estimatedAB + walks)).toFixed(3))
      const ops = parseFloat((obp + slg).toFixed(3))

      const inningsPitched = isPitcher ? played : 0
      const earnedRuns = isPitcher ? runsAgainst : 0
      const era = isPitcher && inningsPitched > 0 ? parseFloat(((earnedRuns / inningsPitched) * 9).toFixed(2)) : 0

      return {
        id: player.id,
        firstName: player.firstName,
        lastName: player.lastName,
        number: player.number,
        position: player.position,
        bats: player.bats,
        throws: player.throws,
        nationality: player.nationality,
        birthDate: player.birthDate?.toISOString() ?? null,
        photo: player.photo,
        teamName: team.name,
        teamColor: team.color,
        teamId: team.id,
        hits,
        doubles,
        triples,
        homeRuns,
        rbi,
        strikeouts,
        walks,
        stolenBases,
        avg,
        slg,
        obp,
        ops,
        atBats: estimatedAB,
        completeGames,
        shutouts,
        saves,
        era,
        inningsPitched,
        pitcherStrikeouts,
        isPitcher,
      }
    })

    return NextResponse.json({
      id: team.id,
      name: team.name,
      shortName: team.shortName,
      color: team.color,
      players: playersWithStats,
      recentResults,
      stats: {
        played,
        won,
        lost,
        pct,
        runsFor,
        runsAgainst,
        runDiff: runsFor - runsAgainst,
        teamHR: teamHREvents,
        teamRBI: teamRBIEvents,
      },
    })
  } catch (error) {
    console.error('Error fetching team detail:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
