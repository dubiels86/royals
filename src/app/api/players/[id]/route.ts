import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const player = await db.player.findUnique({
      where: { id },
      include: {
        team: { select: { id: true, name: true, shortName: true, color: true } },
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

    const isPitcher = player.position === 'P'
    const events = player.matchEvents

    // Count event types (same as players list API)
    const singles = events.filter(e => e.eventType === 'HIT').length
    const doubles = events.filter(e => e.eventType === 'DOUBLE').length
    const triples = events.filter(e => e.eventType === 'TRIPLE').length
    const homeRuns = events.filter(e => e.eventType === 'HOME_RUN').length
    const totalHits = singles + doubles + triples + homeRuns
    const rbi = events.filter(e => e.eventType === 'RBI').length
    const strikeouts = events.filter(e => e.eventType === 'STRIKEOUT').length
    const walks = events.filter(e => e.eventType === 'WALK').length
    const stolenBases = events.filter(e => e.eventType === 'STOLEN_BASE').length
    const hitByPitch = events.filter(e => e.eventType === 'HIT_BY_PITCH').length
    const sacFlies = events.filter(e => e.eventType === 'SAC_FLY').length
    const completeGames = events.filter(e => e.eventType === 'COMPLETE_GAME').length
    const shutouts = events.filter(e => e.eventType === 'SHUTOUT').length
    const saves = events.filter(e => e.eventType === 'SAVE').length

    // Compute batting stats (same formula as players list API)
    const estimatedAB = Math.max(totalHits * 3, 1)
    const avg = parseFloat((totalHits / estimatedAB).toFixed(3))
    const totalBases = singles + (doubles * 2) + (triples * 3) + (homeRuns * 4)
    const slg = parseFloat((totalBases / estimatedAB).toFixed(3))
    const obp = parseFloat(((totalHits + walks) / (estimatedAB + walks)).toFixed(3))
    const ops = parseFloat((obp + slg).toFixed(3))

    // Compute pitcher stats (same formula as players list API)
    const teamMatches = await db.match.count({
      where: { status: 'FINISHED', OR: [{ homeTeamId: player.team.id }, { awayTeamId: player.team.id }] },
    })
    const homeMatches = await db.match.findMany({
      where: { homeTeamId: player.team.id, status: 'FINISHED' },
      select: { awayScore: true },
    })
    const awayMatches = await db.match.findMany({
      where: { awayTeamId: player.team.id, status: 'FINISHED' },
      select: { homeScore: true },
    })
    const runsAgainst = homeMatches.reduce((s, m) => s + m.awayScore, 0) +
      awayMatches.reduce((s, m) => s + m.homeScore, 0)

    const inningsPitched = isPitcher ? teamMatches : 0
    const era = isPitcher && inningsPitched > 0
      ? parseFloat(((runsAgainst / inningsPitched) * 9).toFixed(2))
      : 0
    const pitcherStrikeouts = isPitcher ? strikeouts : 0

    // Build recent match performance (last 5 games)
    const matchEventMap = new Map<string, {
      matchId: string
      date: string
      opponent: string
      opponentColor: string
      isHome: boolean
      events: { eventType: string; inning: number }[]
    }>()

    for (const event of events) {
      const m = event.match
      const isHome = m.homeTeamId === player.teamId
      const opponent = isHome ? m.awayTeam : m.homeTeam

      if (!matchEventMap.has(m.id)) {
        matchEventMap.set(m.id, {
          matchId: m.id,
          date: m.date.toISOString(),
          opponent: opponent.name,
          opponentColor: opponent.color,
          isHome,
          events: [],
        })
      }
      matchEventMap.get(m.id)!.events.push({
        eventType: event.eventType,
        inning: event.inning,
      })
    }

    const recentMatches = Array.from(matchEventMap.values())
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5)
      .map(({ matchId, opponent, opponentColor, isHome, events: matchEvents }) => ({
        matchId,
        opponent,
        opponentColor,
        isHome,
        events: matchEvents,
      }))

    return NextResponse.json({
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
      teamName: player.team.name,
      teamColor: player.team.color,
      teamId: player.team.id,
      hits: singles,
      doubles,
      triples,
      homeRuns,
      rbi,
      strikeouts,
      walks,
      stolenBases,
      hitByPitch,
      sacFlies,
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
      recentMatches,
    })
  } catch (error) {
    console.error('Error fetching player detail:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
