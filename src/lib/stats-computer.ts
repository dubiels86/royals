import { supabase } from '@/lib/supabase'

/**
 * Compute real player statistics from match_events table.
 * Returns a map of playerId -> computed stats.
 * If no match_events exist for a player, returns null for that player.
 */

export interface ComputedBatterStats {
  atBats: number
  hits: number
  doubles: number
  triples: number
  homeRuns: number
  rbi: number
  runs: number
  walks: number
  strikeouts: number
  stolenBases: number
  hbp: number
  sacrificeFlies: number
  avg: number
  slg: number
  obp: number
  ops: number
}

export interface ComputedPitcherStats {
  inningsPitched: number
  strikeouts: number
  hitsAllowed: number
  runsAlloweded: number
  earnedRuns: number
  walksAllowed: number
  homeRunsAllowed: number
  wins: number
  losses: number
  saves: number
  era: number
  whip: number
}

export interface ComputedPlayerStats {
  batterStats: ComputedBatterStats | null
  pitcherStats: ComputedPitcherStats | null
  hasRealStats: boolean
  totalEvents: number
}

// Compute stats for all players who have match_events
export async function computeRealPlayerStats(): Promise<Map<string, ComputedPlayerStats>> {
  const statsMap = new Map<string, ComputedPlayerStats>()

  // Get all match events with player info
  const { data: events, error } = await supabase
    .from('match_events')
    .select('player_id, event_type, value, players(id, position)')

  if (error || !events || events.length === 0) {
    return statsMap
  }

  // Group events by player
  const eventsByPlayer = new Map<string, Map<string, number>>()
  const playerPositions = new Map<string, string>()

  for (const event of events) {
    const playerId = event.player_id
    if (!eventsByPlayer.has(playerId)) {
      eventsByPlayer.set(playerId, new Map())
    }
    const playerEvents = eventsByPlayer.get(playerId)!
    const current = playerEvents.get(event.event_type) || 0
    playerEvents.set(event.event_type, current + (event.value || 1))

    if (event.players) {
      playerPositions.set(playerId, (event.players as any).position)
    }
  }

  // Compute stats for each player
  for (const [playerId, playerEvents] of eventsByPlayer) {
    const position = playerPositions.get(playerId) || ''
    const isPitcher = position === 'P'

    // Get stat values
    const getStat = (key: string): number => playerEvents.get(key) || 0

    // Batter stats
    const ab = getStat('AB')
    const h = getStat('H')
    const doubles = getStat('2B')
    const triples = getStat('3B')
    const hr = getStat('HR')
    const rbi = getStat('RBI')
    const runs = getStat('R')
    const bb = getStat('BB')
    const so = getStat('SO')
    const sb = getStat('SB')
    const hbp = getStat('HBP')
    const sf = getStat('SF')

    // Singles = total hits - doubles - triples - HR
    const singles = Math.max(0, h - doubles - triples - hr)
    const totalBases = singles + (doubles * 2) + (triples * 3) + (hr * 4)

    const avg = ab > 0 ? h / ab : 0
    const slg = ab > 0 ? totalBases / ab : 0
    const obp = (ab + bb + hbp + sf) > 0 ? (h + bb + hbp) / (ab + bb + hbp + sf) : 0
    const ops = obp + slg

    const batterStats: ComputedBatterStats = {
      atBats: ab,
      hits: h,
      doubles,
      triples,
      homeRuns: hr,
      rbi,
      runs,
      walks: bb,
      strikeouts: so,
      stolenBases: sb,
      hbp,
      sacrificeFlies: sf,
      avg: parseFloat(avg.toFixed(3)),
      slg: parseFloat(slg.toFixed(3)),
      obp: parseFloat(obp.toFixed(3)),
      ops: parseFloat(ops.toFixed(3)),
    }

    // Pitcher stats
    const ip = getStat('IP') // Stored in thirds of innings (e.g., 5.1 = 16 thirds)
    const k = getStat('K')
    const hAllowed = getStat('H_ALLOWED')
    const rAllowed = getStat('R_ALLOWED')
    const er = getStat('ER')
    const bbAllowed = getStat('BB_ALLOWED')
    const hrAllowed = getStat('HR_ALLOWED')
    const w = getStat('W')
    const l = getStat('L')
    const sv = getStat('SV')

    const ipDecimal = ip / 3 // Convert thirds to decimal innings
    const era = ipDecimal > 0 ? (er * 9) / ipDecimal : 0
    const whip = ipDecimal > 0 ? (hAllowed + bbAllowed) / ipDecimal : 0

    const pitcherStats: ComputedPitcherStats = {
      inningsPitched: parseFloat(ipDecimal.toFixed(1)),
      strikeouts: k,
      hitsAllowed: hAllowed,
      runsAlloweded: rAllowed,
      earnedRuns: er,
      walksAllowed: bbAllowed,
      homeRunsAllowed: hrAllowed,
      wins: w,
      losses: l,
      saves: sv,
      era: parseFloat(era.toFixed(2)),
      whip: parseFloat(whip.toFixed(2)),
    }

    statsMap.set(playerId, {
      batterStats,
      pitcherStats,
      hasRealStats: true,
      totalEvents: Array.from(playerEvents.values()).reduce((sum, v) => sum + v, 0),
    })
  }

  return statsMap
}

// Compute stats for a single player
export async function computePlayerStats(playerId: string): Promise<ComputedPlayerStats | null> {
  const { data: events, error } = await supabase
    .from('match_events')
    .select('event_type, value')
    .eq('player_id', playerId)

  if (error || !events || events.length === 0) {
    return null
  }

  const playerEvents = new Map<string, number>()
  for (const event of events) {
    const current = playerEvents.get(event.event_type) || 0
    playerEvents.set(event.event_type, current + (event.value || 1))
  }

  const getStat = (key: string): number => playerEvents.get(key) || 0

  // Batter stats
  const ab = getStat('AB')
  const h = getStat('H')
  const doubles = getStat('2B')
  const triples = getStat('3B')
  const hr = getStat('HR')
  const rbi = getStat('RBI')
  const runs = getStat('R')
  const bb = getStat('BB')
  const so = getStat('SO')
  const sb = getStat('SB')
  const hbpStat = getStat('HBP')
  const sf = getStat('SF')

  const singles = Math.max(0, h - doubles - triples - hr)
  const totalBases = singles + (doubles * 2) + (triples * 3) + (hr * 4)

  const avg = ab > 0 ? h / ab : 0
  const slg = ab > 0 ? totalBases / ab : 0
  const obp = (ab + bb + hbpStat + sf) > 0 ? (h + bb + hbpStat) / (ab + bb + hbpStat + sf) : 0
  const ops = obp + slg

  const batterStats: ComputedBatterStats = {
    atBats: ab,
    hits: h,
    doubles,
    triples,
    homeRuns: hr,
    rbi,
    runs,
    walks: bb,
    strikeouts: so,
    stolenBases: sb,
    hbp: hbpStat,
    sacrificeFlies: sf,
    avg: parseFloat(avg.toFixed(3)),
    slg: parseFloat(slg.toFixed(3)),
    obp: parseFloat(obp.toFixed(3)),
    ops: parseFloat(ops.toFixed(3)),
  }

  // Pitcher stats
  const ip = getStat('IP')
  const k = getStat('K')
  const hAllowed = getStat('H_ALLOWED')
  const rAllowed = getStat('R_ALLOWED')
  const er = getStat('ER')
  const bbAllowed = getStat('BB_ALLOWED')
  const hrAllowed = getStat('HR_ALLOWED')
  const w = getStat('W')
  const l = getStat('L')
  const sv = getStat('SV')

  const ipDecimal = ip / 3
  const era = ipDecimal > 0 ? (er * 9) / ipDecimal : 0
  const whip = ipDecimal > 0 ? (hAllowed + bbAllowed) / ipDecimal : 0

  const pitcherStats: ComputedPitcherStats = {
    inningsPitched: parseFloat(ipDecimal.toFixed(1)),
    strikeouts: k,
    hitsAllowed: hAllowed,
    runsAlloweded: rAllowed,
    earnedRuns: er,
    walksAllowed: bbAllowed,
    homeRunsAllowed: hrAllowed,
    wins: w,
    losses: l,
    saves: sv,
    era: parseFloat(era.toFixed(2)),
    whip: parseFloat(whip.toFixed(2)),
  }

  return {
    batterStats,
    pitcherStats,
    hasRealStats: true,
    totalEvents: Array.from(playerEvents.values()).reduce((sum, v) => sum + v, 0),
  }
}
