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

    // Calculate standings with baseball logic (W-L-PCT, GB)
    const standingsData = teams.map(team => {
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
      const runDiff = runsFor - runsAgainst

      return {
        id: team.id,
        name: team.name,
        shortName: team.shortName,
        color: team.color,
        played,
        won,
        lost,
        pct,
        runsFor,
        runsAgainst,
        runDiff,
        gamesBehind: 0, // calculated below
      }
    }).sort((a, b) => b.pct - a.pct || b.runDiff - a.runDiff || b.runsFor - a.runsFor)

    // Calculate Games Behind
    const leaderWins = standingsData[0]?.won || 0
    const leaderLosses = standingsData[0]?.lost || 0
    for (const team of standingsData) {
      team.gamesBehind = parseFloat(((leaderWins - team.won + (team.lost - leaderLosses)) / 2).toFixed(1))
    }

    // Top HR hitters
    const hrEvents = await db.matchEvent.findMany({
      where: { eventType: 'HOME_RUN' },
      include: {
        player: {
          include: { team: { select: { name: true, color: true } } },
        },
      },
    })

    const hitEvents = await db.matchEvent.findMany({
      where: { eventType: 'HIT' },
      include: {
        player: {
          include: { team: { select: { name: true, color: true } } },
        },
      },
    })

    const rbiEvents = await db.matchEvent.findMany({
      where: { eventType: 'RBI' },
      include: {
        player: {
          include: { team: { select: { name: true, color: true } } },
        },
      },
    })

    const doubleEvents = await db.matchEvent.findMany({
      where: { eventType: 'DOUBLE' },
      include: { player: { include: { team: { select: { name: true, color: true } } } } },
    })

    const tripleEvents = await db.matchEvent.findMany({
      where: { eventType: 'TRIPLE' },
      include: { player: { include: { team: { select: { name: true, color: true } } } } },
    })

    // Build hitter map
    const hitterMap = new Map<string, { id: string; firstName: string; lastName: string; number: number; position: string; teamName: string; teamColor: string; homeRuns: number; rbi: number; hits: number; doubles: number; triples: number }>()

    function addHitter(playerId: string, player: { id: string; firstName: string; lastName: string; number: number; position: string; team: { name: string; color: string } }) {
      if (!hitterMap.has(playerId)) {
        hitterMap.set(playerId, {
          id: player.id,
          firstName: player.firstName,
          lastName: player.lastName,
          number: player.number,
          position: player.position,
          teamName: player.team.name,
          teamColor: player.team.color,
          homeRuns: 0,
          rbi: 0,
          hits: 0,
          doubles: 0,
          triples: 0,
        })
      }
      return hitterMap.get(playerId)!
    }

    for (const e of hrEvents) addHitter(e.playerId, e.player).homeRuns++
    for (const e of rbiEvents) addHitter(e.playerId, e.player).rbi++
    for (const e of hitEvents) addHitter(e.playerId, e.player).hits++
    for (const e of doubleEvents) addHitter(e.playerId, e.player).doubles++
    for (const e of tripleEvents) addHitter(e.playerId, e.player).triples++

    // Calculate AVG (approximate using total hits / estimated at-bats)
    const allHitters = Array.from(hitterMap.values())
    for (const h of allHitters) {
      // Estimate atBats: hits + doubles + triples + HR + strikeouts
      // For simplicity, estimate AB as (hits + HR + doubles + triples) * 3 + HR * 2
      const totalHits = h.hits + h.doubles + h.triples + h.homeRuns
      const estimatedAB = Math.max(totalHits * 3, 1)
      ;(h as any).avg = parseFloat((totalHits / estimatedAB).toFixed(3))
    }

    const topHR = allHitters
      .sort((a, b) => b.homeRuns - a.homeRuns || b.rbi - a.rbi)
      .slice(0, 10)
      .map(h => ({
        id: h.id,
        firstName: h.firstName,
        lastName: h.lastName,
        number: h.number,
        position: h.position,
        teamName: h.teamName,
        teamColor: h.teamColor,
        homeRuns: h.homeRuns,
        rbi: h.rbi,
        avg: (h as any).avg,
      }))

    const topRBI = allHitters
      .sort((a, b) => b.rbi - a.rbi || b.homeRuns - a.homeRuns)
      .slice(0, 10)
      .map(h => ({
        id: h.id,
        firstName: h.firstName,
        lastName: h.lastName,
        number: h.number,
        position: h.position,
        teamName: h.teamName,
        teamColor: h.teamColor,
        homeRuns: h.homeRuns,
        rbi: h.rbi,
        avg: (h as any).avg,
      }))

    return NextResponse.json({
      league: { id: league.id, name: league.name, season: league.season },
      standings: standingsData,
      topHR,
      topRBI,
    })
  } catch (error) {
    console.error('Error fetching league:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
