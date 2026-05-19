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
        Lanzador: 'P',
        Receptor: 'C',
        '1B': '1B',
        '2B': '2B',
        '3B': '3B',
        SS: 'SS',
        LF: 'LF',
        CF: 'CF',
        RF: 'RF',
        DH: 'DH',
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

    // Get team match counts for ERA calculation
    const teamIds = [...new Set(players.map(p => p.team.id))]
    const teamMatchCounts = new Map<string, number>()
    for (const teamId of teamIds) {
      const count = await db.match.count({
        where: { status: 'FINISHED', OR: [{ homeTeamId: teamId }, { awayTeamId: teamId }] },
      })
      teamMatchCounts.set(teamId, count)
    }

    // Get team runs against for ERA
    const teamRunsAgainst = new Map<string, number>()
    for (const teamId of teamIds) {
      const homeMatches = await db.match.findMany({
        where: { homeTeamId: teamId, status: 'FINISHED' },
        select: { awayScore: true },
      })
      const awayMatches = await db.match.findMany({
        where: { awayTeamId: teamId, status: 'FINISHED' },
        select: { homeScore: true },
      })
      const totalRA = homeMatches.reduce((s, m) => s + m.awayScore, 0) +
        awayMatches.reduce((s, m) => s + m.homeScore, 0)
      teamRunsAgainst.set(teamId, totalRA)
    }

    const result = players.map(player => {
      const hits = player.matchEvents.filter(e => e.eventType === 'HIT').length
      const doubles = player.matchEvents.filter(e => e.eventType === 'DOUBLE').length
      const triples = player.matchEvents.filter(e => e.eventType === 'TRIPLE').length
      const homeRuns = player.matchEvents.filter(e => e.eventType === 'HOME_RUN').length
      const rbi = player.matchEvents.filter(e => e.eventType === 'RBI').length
      const strikeouts = player.matchEvents.filter(e => e.eventType === 'STRIKEOUT').length
      const walks = player.matchEvents.filter(e => e.eventType === 'WALK').length
      const stolenBases = player.matchEvents.filter(e => e.eventType === 'STOLEN_BASE').length
      const hitByPitch = player.matchEvents.filter(e => e.eventType === 'HIT_BY_PITCH').length
      const sacFlies = player.matchEvents.filter(e => e.eventType === 'SAC_FLY').length
      const completeGames = player.matchEvents.filter(e => e.eventType === 'COMPLETE_GAME').length
      const shutouts = player.matchEvents.filter(e => e.eventType === 'SHUTOUT').length
      const saves = player.matchEvents.filter(e => e.eventType === 'SAVE').length

      const totalHits = hits + doubles + triples + homeRuns
      const estimatedAB = Math.max(totalHits * 3, 1)
      const avg = parseFloat((totalHits / estimatedAB).toFixed(3))

      const totalBases = hits + (doubles * 2) + (triples * 3) + (homeRuns * 4)
      const slg = parseFloat((totalBases / estimatedAB).toFixed(3))
      const obp = parseFloat(((totalHits + walks) / (estimatedAB + walks)).toFixed(3))
      const ops = parseFloat((obp + slg).toFixed(3))

      const isPitcher = player.position === 'P'
      const teamMatches = teamMatchCounts.get(player.team.id) || 0
      const inningsPitched = isPitcher ? teamMatches : 0
      const ra = teamRunsAgainst.get(player.team.id) || 0
      const era = isPitcher && inningsPitched > 0 ? parseFloat(((ra / inningsPitched) * 9).toFixed(2)) : 0
      const pitcherStrikeouts = isPitcher ? strikeouts : 0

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
        teamName: player.team.name,
        teamColor: player.team.color,
        teamId: player.team.id,
        hits,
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
      }
    })

    // Sort by HR desc by default for non-pitchers, ERA for pitchers
    result.sort((a, b) => {
      if (a.isPitcher && !b.isPitcher) return 1
      if (!a.isPitcher && b.isPitcher) return -1
      if (a.isPitcher && b.isPitcher) return a.era - b.era
      return b.homeRuns - a.homeRuns
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching players:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
