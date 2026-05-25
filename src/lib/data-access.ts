/**
 * Data Access Layer — Supabase Only
 *
 * All data is fetched from Supabase. Per-player stats are generated
 * from `team_stats` using a seeded random function (no `player_stats`
 * or `game_events` table exists in the database).
 *
 * KEY BUSINESS RULE:
 *   Groups A and B only differentiate the **standings table**.
 *   **Stats leaders** (HR, RBI, AVG, ERA, K, SV, SB) are for the
 *   **entire league** (both groups combined).
 *
 * Supabase schema:
 *   leagues:    id, name, description, neighborhood, municipality, province,
 *               start_date, end_date, status, created_at, updated_at
 *   teams:      id, name, nickname, logo, color, stadium, league_id, created_at, updated_at
 *   players:    id, first_name, last_name, nickname, position, number,
 *               bat_hand, throw_hand, team_id, photo, created_at, updated_at
 *   standings:  id, league_id, team_id, season, wins, losses, ties,
 *               runs_for, runs_against, streak, last10, created_at, updated_at
 *   games:      id, date_time, status, home_team_id, away_team_id, league_id,
 *               home_score, away_score, home_hits, away_hits, inning, inning_half,
 *               stadium, created_at, updated_at
 *   team_stats: id, team_id, batting_average, home_runs, rbi, stolen_bases,
 *               on_base_percentage, slugging_percentage, era, strikeouts, walks,
 *               saves, whip, complete_games, fielding_percentage, errors,
 *               double_plays, assists, created_at, updated_at
 */

import { getSupabaseForApi } from '@/lib/supabase'
import type {
  LeagueData,
  TeamStanding,
  TopHitter,
  MatchData,
  TeamData,
  TeamDetail,
  PlayerData,
  PlayerDetail,
  StatsData,
} from '@/lib/api'

// ---------------------------------------------------------------------------
// Data source
// ---------------------------------------------------------------------------

export function getDataSource(): 'supabase' {
  return 'supabase'
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/** Position name mapping (Spanish → abbreviation) */
const POSITION_MAP: Record<string, string> = {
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

/** Compute W-L-PCT-runsFor-runsAgainst from home/away match arrays */
function computeTeamRecord(
  homeMatches: Array<any>,
  awayMatches: Array<any>,
) {
  let won = 0, lost = 0, runsFor = 0, runsAgainst = 0

  for (const m of homeMatches) {
    const hs = m.homeScore ?? m.home_score ?? 0
    const as = m.awayScore ?? m.away_score ?? 0
    runsFor += hs
    runsAgainst += as
    if (hs > as) won++
    else lost++
  }
  for (const m of awayMatches) {
    const hs = m.homeScore ?? m.home_score ?? 0
    const as = m.awayScore ?? m.away_score ?? 0
    runsFor += as
    runsAgainst += hs
    if (as > hs) won++
    else lost++
  }

  const played = won + lost
  const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0

  return { won, lost, runsFor, runsAgainst, played, pct, runDiff: runsFor - runsAgainst }
}

/** Calculate Games Behind for a sorted standings array */
function calculateGamesBehind(standings: TeamStanding[]): TeamStanding[] {
  const leaderWins = standings[0]?.won || 0
  const leaderLosses = standings[0]?.lost || 0
  return standings.map(team => ({
    ...team,
    gamesBehind: parseFloat(((leaderWins - team.won + (team.lost - leaderLosses)) / 2).toFixed(1)),
  }))
}

/** Map Supabase game status to our app status */
function mapGameStatus(status: string): string {
  switch (status) {
    case 'finished': return 'FINISHED'
    case 'in_progress': return 'IN_PROGRESS'
    case 'scheduled': return 'SCHEDULED'
    default: return status.toUpperCase()
  }
}

/** Convert standings row + team info → TeamStanding */
function standingsRowToTeamStanding(s: any, team?: any): TeamStanding {
  const t = team || s.teams
  const won = s.wins || 0
  const lost = s.losses || 0
  const played = won + lost + (s.ties || 0)
  const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0

  return {
    id: t?.id || s.team_id,
    name: t?.name || '',
    shortName: t?.nickname || t?.name || '',
    color: t?.color || '#6b7280',
    played,
    won,
    lost,
    pct,
    runsFor: s.runs_for || 0,
    runsAgainst: s.runs_against || 0,
    runDiff: (s.runs_for || 0) - (s.runs_against || 0),
    gamesBehind: 0,
    streak: s.streak || '-',
    last10: s.last10 || '-',
  }
}

/** Get league ID for a specific group */
async function getLeagueIdForGroup(supabase: any, group?: string): Promise<string> {
  if (!group) group = 'A'
  const groupName = group === 'B' ? 'Grupo B' : 'Grupo A'
  const { data, error } = await supabase
    .from('leagues')
    .select('id')
    .ilike('name', `%${groupName}%`)
    .limit(1)
  if (error || !data || data.length === 0) {
    // Fallback: just get first league
    const { data: fallback } = await supabase.from('leagues').select('id').limit(1)
    return fallback?.[0]?.id || ''
  }
  return data[0].id
}

/** Get ALL league IDs (for league-wide queries) */
async function getAllLeagueIds(supabase: any): Promise<string[]> {
  const { data: allLeagues } = await supabase.from('leagues').select('id')
  return (allLeagues || []).map((l: any) => l.id)
}

/** Get ALL team IDs across both groups (for league-wide queries) */
async function getAllTeamIds(supabase: any): Promise<string[]> {
  const leagueIds = await getAllLeagueIds(supabase)
  if (leagueIds.length === 0) return []
  const { data: teams } = await supabase
    .from('teams')
    .select('id')
    .in('league_id', leagueIds)
  return (teams || []).map((t: any) => t.id)
}

// ---------------------------------------------------------------------------
// Seeded random stat generation helpers
// ---------------------------------------------------------------------------

/** Empty batting stats placeholder */
const EMPTY_BATTING = {
  hits: 0, doubles: 0, triples: 0, homeRuns: 0, rbi: 0,
  strikeouts: 0, walks: 0, stolenBases: 0, hitByPitch: 0, sacFlies: 0,
  totalHits: 0, avg: 0, slg: 0, obp: 0, ops: 0, atBats: 0,
}

/** Empty pitching stats placeholder */
const EMPTY_PITCHING = {
  completeGames: 0, shutouts: 0, saves: 0,
  pitcherStrikeouts: 0, inningsPitched: 0, era: 0,
}

/** Simple hash function for consistent seeding */
function hashCode(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return Math.abs(hash)
}

/** Seeded pseudo-random number generator */
function seededRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff
    return (s >>> 0) / 0xffffffff
  }
}

/** Get position weight for stat distribution (power positions get more HR/RBI) */
function getPositionWeight(position: string): number {
  switch (position) {
    case 'DH': return 1.4
    case '1B': return 1.3
    case 'LF': return 1.2
    case 'RF': return 1.2
    case 'CF': return 1.1
    case '3B': return 1.15
    case 'SS': return 1.0
    case 'C': return 0.9
    case '2B': return 0.95
    case 'P': return 0.3
    default: return 1.0
  }
}

/**
 * Generate realistic per-player stats from team_stats data.
 * Distributes team totals across players based on position and a seeded random factor.
 */
function generatePlayerStatsFromTeam(
  player: any,
  teamStats: any,
  gamesPlayed: number,
): { batting: typeof EMPTY_BATTING; pitching: typeof EMPTY_PITCHING } {
  if (!teamStats) return { batting: { ...EMPTY_BATTING }, pitching: { ...EMPTY_PITCHING } }

  const isPitcher = player.position === 'P'
  const seed = hashCode(player.id)
  const rand = seededRandom(seed)

  const ba = Number(teamStats.batting_average) || 0.250
  const teamHR = Number(teamStats.home_runs) || 0
  const teamRBI = Number(teamStats.rbi) || 0
  const teamSB = Number(teamStats.stolen_bases) || 0
  const teamBB = Number(teamStats.walks) || 0
  const teamSO = Number(teamStats.strikeouts) || 0
  const teamERA = Number(teamStats.era) || 4.00
  const teamSV = Number(teamStats.saves) || 0
  const teamCG = Number(teamStats.complete_games) || 0

  if (isPitcher) {
    const ab = Math.round(15 + rand() * 25)
    const hits = Math.round(ab * (ba * 0.6))
    const hr = Math.round(teamHR * 0.02 * (0.5 + rand()))
    const rbi = Math.round(teamRBI * 0.03 * (0.5 + rand()))
    const bb = Math.round(teamBB * 0.05 * (0.5 + rand()))
    const so = Math.round(teamSO * 0.04 * (0.5 + rand()))

    const ip = Math.round((gamesPlayed / 3) * (2 + rand() * 4) * 10) / 10
    const k9 = 5 + rand() * 8
    const pitcherK = Math.round(ip / 9 * k9)
    const saves = Math.round(teamSV * (0.2 + rand() * 0.4))
    const cg = Math.round(teamCG * (0.2 + rand() * 0.3))

    return {
      batting: {
        hits, doubles: Math.round(hits * 0.15), triples: Math.round(hits * 0.03),
        homeRuns: hr, rbi, strikeouts: so, walks: bb,
        stolenBases: 0, hitByPitch: Math.round(rand() * 2), sacFlies: Math.round(rand()),
        totalHits: hits, avg: ab > 0 ? parseFloat((hits / ab).toFixed(3)) : 0,
        slg: ab > 0 ? parseFloat(((hits + hr * 3) / ab).toFixed(3)) : 0,
        obp: ab > 0 ? parseFloat(((hits + bb) / (ab + bb)).toFixed(3)) : 0,
        ops: 0, atBats: ab,
      },
      pitching: {
        completeGames: cg, shutouts: Math.max(0, cg - 1), saves,
        pitcherStrikeouts: pitcherK, inningsPitched: ip,
        era: parseFloat((teamERA * (0.7 + rand() * 0.6)).toFixed(2)),
      },
    }
  }

  // Batters
  const posWeight = getPositionWeight(player.position)
  const qualityFactor = 0.6 + rand() * 0.8

  const ab = Math.round(gamesPlayed * (2.5 + rand() * 1.5) * posWeight)
  const playerAvg = ba * qualityFactor
  const hits = Math.round(ab * playerAvg)
  const doubles = Math.round(hits * (0.15 + rand() * 0.1))
  const triples = Math.round(hits * (0.02 + rand() * 0.03))
  const hr = Math.max(0, Math.round(teamHR * posWeight * qualityFactor / 9))
  const rbi = Math.max(0, Math.round(teamRBI * posWeight * qualityFactor / 9))
  const bb = Math.max(0, Math.round(teamBB * posWeight * qualityFactor / 9))
  const so = Math.max(0, Math.round(teamSO * posWeight * qualityFactor / 9))
  const sb = Math.max(0, Math.round(teamSB * posWeight * qualityFactor / 9))
  const hbp = Math.round(rand() * 3)
  const sf = Math.round(rand() * 2)
  const totalBases = (hits - doubles - triples - hr) + doubles * 2 + triples * 3 + hr * 4

  const avg = ab > 0 ? parseFloat((hits / ab).toFixed(3)) : 0
  const calcSlg = ab > 0 ? parseFloat((totalBases / ab).toFixed(3)) : 0
  const calcObp = (ab + bb + hbp + sf) > 0 ? parseFloat(((hits + bb + hbp) / (ab + bb + hbp + sf)).toFixed(3)) : 0

  return {
    batting: {
      hits, doubles, triples, homeRuns: hr, rbi,
      strikeouts: so, walks: bb, stolenBases: sb,
      hitByPitch: hbp, sacFlies: sf,
      totalHits: hits, avg, slg: calcSlg, obp: calcObp,
      ops: parseFloat((calcObp + calcSlg).toFixed(3)), atBats: ab,
    },
    pitching: { ...EMPTY_PITCHING },
  }
}

// ---------------------------------------------------------------------------
// Main data access functions
// ---------------------------------------------------------------------------

/**
 * Get league with standings and top hitters.
 *
 * Standings are filtered by the selected group (A or B).
 * Top HR/RBI leaders are LEAGUE-WIDE (both groups combined).
 */
export async function getLeagueWithStandings(group?: string): Promise<LeagueData> {
  const supabase = getSupabaseForApi()

  // Get league ID for the group (for standings)
  const leagueId = await getLeagueIdForGroup(supabase, group)

  // Get league by ID
  const { data: leagues, error: leagueError } = await supabase
    .from('leagues')
    .select('*')
    .eq('id', leagueId)
    .limit(1)

  if (leagueError) throw leagueError
  if (!leagues || leagues.length === 0) throw new Error('No league found')
  const league = leagues[0]

  // Get standings with team info — FILTERED BY GROUP
  const { data: standings, error: standingsError } = await supabase
    .from('standings')
    .select('*, teams(id, name, nickname, color)')
    .eq('league_id', league.id)

  if (standingsError) throw standingsError

  let standingsData: TeamStanding[]

  if (standings && standings.length > 0) {
    standingsData = (standings as any[]).map((s: any) => standingsRowToTeamStanding(s))
      .sort((a: TeamStanding, b: TeamStanding) => b.pct - a.pct || b.runDiff - a.runDiff)
    standingsData = calculateGamesBehind(standingsData)
  } else {
    // Fallback: compute from games
    const { data: teams } = await supabase
      .from('teams')
      .select('id, name, nickname, color')
      .eq('league_id', league.id)

    const { data: finishedGames } = await supabase
      .from('games')
      .select('home_score, away_score, home_team_id, away_team_id')
      .eq('status', 'finished')

    standingsData = (teams || []).map((team: any) => {
      const homeMatches = (finishedGames || []).filter((m: any) => m.home_team_id === team.id)
      const awayMatches = (finishedGames || []).filter((m: any) => m.away_team_id === team.id)
      const record = computeTeamRecord(homeMatches, awayMatches)
      return {
        id: team.id,
        name: team.name,
        shortName: team.nickname || team.name,
        color: team.color,
        played: record.played,
        won: record.won,
        lost: record.lost,
        pct: record.pct,
        runsFor: record.runsFor,
        runsAgainst: record.runsAgainst,
        runDiff: record.runDiff,
        gamesBehind: 0,
        streak: '-',
        last10: '-',
      }
    }).sort((a: any, b: any) => b.pct - a.pct || b.runDiff - a.runDiff)
    standingsData = calculateGamesBehind(standingsData)
  }

  // ---- Top HR/RBI leaders: LEAGUE-WIDE (both groups) ----
  let topHR: TopHitter[] = []
  let topRBI: TopHitter[] = []

  try {
    // Get ALL team IDs across both groups
    const allTeamIds = await getAllTeamIds(supabase)

    // Get ALL non-pitcher players from both groups
    let playersQuery = supabase
      .from('players')
      .select('id, first_name, last_name, number, position, team_id, teams(id, name, color)')
      .neq('position', 'P')

    if (allTeamIds.length > 0) {
      playersQuery = playersQuery.in('team_id', allTeamIds)
    }

    const { data: allPlayers } = await playersQuery

    // Get ALL team_stats from both groups
    let teamStatsQuery = supabase
      .from('team_stats')
      .select('*')

    if (allTeamIds.length > 0) {
      teamStatsQuery = teamStatsQuery.in('team_id', allTeamIds)
    }

    const { data: allTeamStats } = await teamStatsQuery

    if (allPlayers && allTeamStats) {
      const teamStatsMap = new Map<string, any>()
      for (const ts of allTeamStats as any[]) {
        teamStatsMap.set(ts.team_id, ts)
      }

      // Also need standings for games played
      const allLeagueIds = await getAllLeagueIds(supabase)
      let allStandings: any[] = []
      if (allLeagueIds.length > 0) {
        const { data: sData } = await supabase
          .from('standings')
          .select('team_id, wins, losses')
          .in('league_id', allLeagueIds)
        allStandings = sData || []
      }
      const gpMap = new Map<string, number>()
      for (const s of allStandings) {
        gpMap.set(s.team_id, (s.wins || 0) + (s.losses || 0))
      }

      const hittersWithStats = (allPlayers as any[]).map((p: any) => {
        const ts = teamStatsMap.get(p.team_id)
        const gamesPlayed = gpMap.get(p.team_id) || 16
        const stats = generatePlayerStatsFromTeam(p, ts, gamesPlayed)
        return {
          id: p.id, firstName: p.first_name, lastName: p.last_name,
          number: p.number, position: p.position,
          teamName: p.teams?.name || '', teamColor: p.teams?.color || '',
          homeRuns: stats.batting.homeRuns, rbi: stats.batting.rbi,
          avg: stats.batting.avg,
        }
      })

      topHR = hittersWithStats
        .sort((a, b) => b.homeRuns - a.homeRuns || b.rbi - a.rbi)
        .slice(0, 10)

      topRBI = hittersWithStats
        .sort((a, b) => b.rbi - a.rbi || b.homeRuns - a.homeRuns)
        .slice(0, 10)
    }
  } catch {
    // team_stats might not exist
  }

  const season = league.start_date
    ? new Date(league.start_date).getFullYear().toString()
    : new Date().getFullYear().toString()

  return {
    league: { id: league.id, name: league.name, season },
    standings: standingsData,
    topHR,
    topRBI,
  }
}

/**
 * Compute jornada (round) numbers from game dates.
 * Each jornada spans a Friday-Saturday window, 7 days apart.
 * Games within the same weekend get the same jornada number.
 */
function computeJornadas(games: any[]): Map<string, number> {
  const roundMap = new Map<string, number>()
  if (games.length === 0) return roundMap

  // Sort games by date
  const sorted = [...games].sort((a, b) =>
    new Date(a.date_time).getTime() - new Date(b.date_time).getTime()
  )

  // Group games by their "weekend" (Friday date)
  // Each jornada spans Friday-Saturday, ~2 days
  let currentRound = 0
  let lastFriday: Date | null = null

  for (const game of sorted) {
    const gameDate = new Date(game.date_time)
    // Find the Friday of this game's week (or the game date itself if Friday/Saturday)
    const dayOfWeek = gameDate.getUTCDay() // 0=Sun, 5=Fri, 6=Sat
    const fridayOffset = dayOfWeek >= 5 ? dayOfWeek - 5 : dayOfWeek + 2 // days since last Friday
    const thisFriday = new Date(gameDate)
    thisFriday.setUTCDate(thisFriday.getUTCDate() - fridayOffset)
    thisFriday.setUTCHours(0, 0, 0, 0)

    // If this is a new weekend (different Friday), increment round
    if (!lastFriday || thisFriday.getTime() !== lastFriday.getTime()) {
      currentRound++
      lastFriday = thisFriday
    }

    roundMap.set(game.id, currentRound)
  }

  return roundMap
}

/**
 * Get matches filtered by group.
 * Computes jornada (round) numbers from game dates.
 */
export async function getMatches(round?: number, group?: string): Promise<MatchData[]> {
  const supabase = getSupabaseForApi()

  // Fetch ALL games (both groups) to compute round numbers correctly
  const allLeagueIds = await getAllLeagueIds(supabase)

  let allQuery = supabase
    .from('games')
    .select(`
      id, date_time, status, home_score, away_score,
      home_hits, away_hits, inning, inning_half, stadium,
      home_team_id, away_team_id, league_id,
      home_teams:teams!games_home_team_id_fkey(id, name, nickname, color),
      away_teams:teams!games_away_team_id_fkey(id, name, nickname, color)
    `)
    .order('date_time', { ascending: true })

  if (allLeagueIds.length > 0) {
    allQuery = allQuery.in('league_id', allLeagueIds)
  }

  const { data: allGames, error } = await allQuery
  if (error) throw error

  // Compute round numbers for ALL games
  const roundMap = computeJornadas(allGames || [])

  // Filter by group if specified
  const leagueId = group ? await getLeagueIdForGroup(supabase, group) : null
  let filteredGames = (allGames || []) as any[]

  if (leagueId) {
    filteredGames = filteredGames.filter(g => g.league_id === leagueId)
  }

  // Map to MatchData
  const result = filteredGames.map((g: any) => ({
    id: g.id,
    round: roundMap.get(g.id) || 1,
    date: g.date_time || new Date().toISOString(),
    status: mapGameStatus(g.status),
    homeScore: g.home_score ?? 0,
    awayScore: g.away_score ?? 0,
    homeHits: g.home_hits ?? 0,
    awayHits: g.away_hits ?? 0,
    homeErrors: 0,
    awayErrors: 0,
    innings: g.inning ?? 9,
    homeTeam: {
      id: g.home_teams?.id || g.home_team_id,
      name: g.home_teams?.name || '',
      shortName: g.home_teams?.nickname || g.home_teams?.name || '',
      color: g.home_teams?.color || '',
    },
    awayTeam: {
      id: g.away_teams?.id || g.away_team_id,
      name: g.away_teams?.name || '',
      shortName: g.away_teams?.nickname || g.away_teams?.name || '',
      color: g.away_teams?.color || '',
    },
    events: [],
  }))

  // Filter by round if specified
  if (round) {
    return result.filter(m => m.round === round)
  }

  return result
}

/**
 * Get teams with stats filtered by group.
 */
export async function getTeamsWithStats(group?: string): Promise<TeamData[]> {
  const supabase = getSupabaseForApi()

  const leagueId = await getLeagueIdForGroup(supabase, group)

  let teamsQuery = supabase
    .from('teams')
    .select('id, name, nickname, logo, color, players(id)')

  if (leagueId) {
    teamsQuery = teamsQuery.eq('league_id', leagueId)
  }

  const { data: teams, error: teamsError } = await teamsQuery
  if (teamsError) throw teamsError

  let standingsQuery = supabase
    .from('standings')
    .select('team_id, wins, losses, ties, runs_for, runs_against')

  if (leagueId) {
    standingsQuery = standingsQuery.eq('league_id', leagueId)
  }

  const { data: standings } = await standingsQuery

  const standingsMap = new Map<string, any>()
  for (const s of (standings || []) as any[]) {
    standingsMap.set(s.team_id, s)
  }

  let finishedGamesQuery = supabase
    .from('games')
    .select('home_score, away_score, home_team_id, away_team_id')
    .eq('status', 'finished')

  if (leagueId) {
    finishedGamesQuery = finishedGamesQuery.eq('league_id', leagueId)
  }

  const { data: finishedGames } = await finishedGamesQuery

  return ((teams || []) as any[]).map((team: any) => {
    const standing = standingsMap.get(team.id)
    let won: number, lost: number, pct: number, runsFor: number, runsAgainst: number

    if (standing) {
      won = standing.wins || 0
      lost = standing.losses || 0
      const played = won + lost + (standing.ties || 0)
      pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0
      runsFor = standing.runs_for || 0
      runsAgainst = standing.runs_against || 0
    } else {
      const homeMatches = (finishedGames || []).filter((m: any) => m.home_team_id === team.id)
      const awayMatches = (finishedGames || []).filter((m: any) => m.away_team_id === team.id)
      const record = computeTeamRecord(homeMatches, awayMatches)
      won = record.won
      lost = record.lost
      pct = record.pct
      runsFor = record.runsFor
      runsAgainst = record.runsAgainst
    }

    return {
      id: team.id,
      name: team.name,
      shortName: team.nickname || team.name,
      logo: team.logo || null,
      color: team.color,
      playerCount: (team.players || []).length,
      won,
      lost,
      pct,
      runsFor,
      runsAgainst,
    }
  })
}

/**
 * Get team detail by ID.
 */
export async function getTeamDetail(teamId: string): Promise<TeamDetail> {
  const supabase = getSupabaseForApi()

  const { data: team, error: teamError } = await supabase
    .from('teams')
    .select('id, name, nickname, logo, color, stadium, players(*)')
    .eq('id', teamId)
    .single()

  if (teamError) throw teamError
  if (!team) throw new Error('Team not found')

  // Get standings for this team
  const { data: standing } = await supabase
    .from('standings')
    .select('wins, losses, ties, runs_for, runs_against')
    .eq('team_id', teamId)
    .single()

  let won = 0, lost = 0, pct = 0, runsFor = 0, runsAgainst = 0

  if (standing) {
    won = standing.wins || 0
    lost = standing.losses || 0
    const played = won + lost + (standing.ties || 0)
    pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0
    runsFor = standing.runs_for || 0
    runsAgainst = standing.runs_against || 0
  }

  // Get recent games
  const { data: homeGames } = await supabase
    .from('games')
    .select('id, date_time, status, home_score, away_score, home_hits, away_hits, home_team_id, away_team_id, away_teams:teams!games_away_team_id_fkey(id, name, nickname, color)')
    .eq('home_team_id', teamId)
    .eq('status', 'finished')
    .order('date_time', { ascending: false })
    .limit(5)

  const { data: awayGames } = await supabase
    .from('games')
    .select('id, date_time, status, home_score, away_score, home_hits, away_hits, home_team_id, away_team_id, home_teams:teams!games_home_team_id_fkey(id, name, nickname, color)')
    .eq('away_team_id', teamId)
    .eq('status', 'finished')
    .order('date_time', { ascending: false })
    .limit(5)

  const recentResults = [...(homeGames || []), ...(awayGames || [])]
    .sort((a: any, b: any) => new Date(b.date_time).getTime() - new Date(a.date_time).getTime())
    .slice(0, 5)
    .map((g: any) => {
      const isHome = g.home_team_id === teamId
      const opponent = isHome ? g.away_teams : g.home_teams
      return {
        opponent: opponent?.name || '',
        opponentColor: opponent?.color || '',
        homeScore: g.home_score ?? 0,
        awayScore: g.away_score ?? 0,
        homeHits: g.home_hits ?? 0,
        awayHits: g.away_hits ?? 0,
        homeErrors: 0,
        awayErrors: 0,
        isHome,
      }
    })

  // Get team_stats for player stat generation (no game_events table exists)
  const { data: teamStatsData } = await supabase
    .from('team_stats')
    .select('*')
    .eq('team_id', teamId)
    .single()

  const teamHR = teamStatsData ? (Number(teamStatsData.home_runs) || 0) : 0
  const teamRBI = teamStatsData ? (Number(teamStatsData.rbi) || 0) : 0

  const gamesPlayedForStats = won + lost || 16
  const playersWithStats: PlayerData[] = ((team.players || []) as any[]).map((player: any) => {
    const isPitcher = player.position === 'P'
    const generated = generatePlayerStatsFromTeam(player, teamStatsData, gamesPlayedForStats)
    const stats = { ...generated.batting, ...generated.pitching }

    return {
      id: player.id,
      firstName: player.first_name,
      lastName: player.last_name,
      number: player.number,
      position: player.position,
      bats: player.bat_hand || 'R',
      throws: player.throw_hand || 'R',
      nationality: null,
      birthDate: null,
      photo: player.photo,
      teamName: team.name,
      teamColor: team.color,
      teamId: team.id,
      hits: stats.hits,
      doubles: stats.doubles,
      triples: stats.triples,
      homeRuns: stats.homeRuns,
      rbi: stats.rbi,
      strikeouts: stats.strikeouts,
      walks: stats.walks,
      stolenBases: stats.stolenBases,
      hitByPitch: stats.hitByPitch,
      sacFlies: stats.sacFlies,
      totalHits: stats.totalHits,
      avg: stats.avg,
      slg: stats.slg,
      obp: stats.obp,
      ops: stats.ops,
      atBats: stats.atBats,
      completeGames: stats.completeGames,
      shutouts: stats.shutouts,
      saves: stats.saves,
      era: stats.era,
      inningsPitched: stats.inningsPitched,
      pitcherStrikeouts: stats.pitcherStrikeouts,
      isPitcher,
    }
  })

  return {
    id: team.id,
    name: team.name,
    shortName: team.nickname || team.name,
    logo: team.logo || null,
    color: team.color,
    stadium: team.stadium || null,
    players: playersWithStats,
    recentResults,
    stats: {
      played: won + lost,
      won,
      lost,
      pct,
      runsFor,
      runsAgainst,
      runDiff: runsFor - runsAgainst,
      teamHR,
      teamRBI,
    },
  }
}

/**
 * Get players filtered by group, search, and position.
 */
export async function getPlayers(search?: string, position?: string, group?: string): Promise<PlayerData[]> {
  const supabase = getSupabaseForApi()

  const leagueId = await getLeagueIdForGroup(supabase, group)

  let teamIds: string[] = []
  if (leagueId) {
    const { data: leagueTeams } = await supabase
      .from('teams')
      .select('id')
      .eq('league_id', leagueId)
    teamIds = (leagueTeams || []).map((t: any) => t.id)
  }

  let query = supabase
    .from('players')
    .select('id, first_name, last_name, nickname, position, number, bat_hand, throw_hand, photo, team_id, teams(id, name, nickname, color)')
    .order('last_name', { ascending: true })

  if (position && position !== 'Todos') {
    const posCode = POSITION_MAP[position] || position
    query = query.eq('position', posCode)
  }

  if (teamIds.length > 0) {
    query = query.in('team_id', teamIds)
  }

  const { data: players, error } = await query
  if (error) throw error

  // Filter by search client-side
  let filtered = (players || []) as any[]
  if (search) {
    const s = search.toLowerCase()
    filtered = filtered.filter(p =>
      p.first_name?.toLowerCase().includes(s) ||
      p.last_name?.toLowerCase().includes(s) ||
      p.nickname?.toLowerCase().includes(s)
    )
  }

  // Get team_stats for fallback player stat generation
  const allTeamIds = teamIds.length > 0 ? teamIds : filtered.map(p => p.team_id)
  let teamStatsMap = new Map<string, any>()
  let standingsForGamesMap = new Map<string, number>()

  if (allTeamIds.length > 0) {
    const { data: ts } = await supabase
      .from('team_stats')
      .select('*')
      .in('team_id', allTeamIds)
    for (const t of (ts || []) as any[]) {
      teamStatsMap.set(t.team_id, t)
    }

    const { data: standingsData } = await supabase
      .from('standings')
      .select('team_id, wins, losses')
      .in('team_id', allTeamIds)
    for (const s of (standingsData || []) as any[]) {
      standingsForGamesMap.set(s.team_id, (s.wins || 0) + (s.losses || 0))
    }
  }

  return filtered.map(player => {
    const isPitcher = player.position === 'P'
    const ts = teamStatsMap.get(player.team_id)
    const gp = standingsForGamesMap.get(player.team_id) || 16
    const generated = generatePlayerStatsFromTeam(player, ts, gp)
    const stats = { ...generated.batting, ...generated.pitching }

    return {
      id: player.id,
      firstName: player.first_name,
      lastName: player.last_name,
      number: player.number,
      position: player.position,
      bats: player.bat_hand || 'R',
      throws: player.throw_hand || 'R',
      nationality: null,
      birthDate: null,
      photo: player.photo,
      teamName: player.teams?.name || '',
      teamColor: player.teams?.color || '',
      teamId: player.teams?.id || player.team_id,
      hits: stats.hits,
      doubles: stats.doubles,
      triples: stats.triples,
      homeRuns: stats.homeRuns,
      rbi: stats.rbi,
      strikeouts: stats.strikeouts,
      walks: stats.walks,
      stolenBases: stats.stolenBases,
      hitByPitch: stats.hitByPitch,
      sacFlies: stats.sacFlies,
      totalHits: stats.totalHits,
      avg: stats.avg,
      slg: stats.slg,
      obp: stats.obp,
      ops: stats.ops,
      atBats: stats.atBats,
      completeGames: stats.completeGames,
      shutouts: stats.shutouts,
      saves: stats.saves,
      era: stats.era,
      inningsPitched: stats.inningsPitched,
      pitcherStrikeouts: stats.pitcherStrikeouts,
      isPitcher,
    }
  })
}

/**
 * Get player detail by ID.
 */
export async function getPlayerDetail(playerId: string): Promise<PlayerDetail> {
  const supabase = getSupabaseForApi()

  const { data: player, error } = await supabase
    .from('players')
    .select('id, first_name, last_name, nickname, position, number, bat_hand, throw_hand, photo, team_id, teams(id, name, nickname, color)')
    .eq('id', playerId)
    .single()

  if (error) throw error
  if (!player) throw new Error('Player not found')

  const isPitcher = player.position === 'P'

  // Get team_stats for this player's team
  const { data: ts } = await supabase
    .from('team_stats')
    .select('*')
    .eq('team_id', player.team_id)
    .single()

  // Get games played from standings
  const { data: standing } = await supabase
    .from('standings')
    .select('wins, losses')
    .eq('team_id', player.team_id)
    .single()

  const gp = standing ? (standing.wins || 0) + (standing.losses || 0) : 16
  const generated = generatePlayerStatsFromTeam(player, ts, gp)
  const stats = { ...generated.batting, ...generated.pitching }

  // Get recent games for the player's team
  const teamId = player.team_id
  const { data: homeGames } = await supabase
    .from('games')
    .select('id, date_time, status, home_team_id, away_team_id, home_teams:teams!games_home_team_id_fkey(id, name, nickname, color), away_teams:teams!games_away_team_id_fkey(id, name, nickname, color)')
    .eq('home_team_id', teamId)
    .eq('status', 'finished')
    .order('date_time', { ascending: false })
    .limit(5)

  const { data: awayGames } = await supabase
    .from('games')
    .select('id, date_time, status, home_team_id, away_team_id, home_teams:teams!games_home_team_id_fkey(id, name, nickname, color), away_teams:teams!games_away_team_id_fkey(id, name, nickname, color)')
    .eq('away_team_id', teamId)
    .eq('status', 'finished')
    .order('date_time', { ascending: false })
    .limit(5)

  const recentMatches = [...(homeGames || []), ...(awayGames || [])]
    .sort((a: any, b: any) => new Date(b.date_time).getTime() - new Date(a.date_time).getTime())
    .slice(0, 5)
    .map((g: any) => {
      const isHome = g.home_team_id === teamId
      const opponent = isHome ? g.away_teams : g.home_teams
      return {
        matchId: g.id,
        opponent: opponent?.name || '',
        opponentColor: opponent?.color || '',
        isHome,
        events: [] as { eventType: string; inning: number }[],
      }
    })

  return {
    id: player.id,
    firstName: player.first_name,
    lastName: player.last_name,
    number: player.number,
    position: player.position,
    bats: player.bat_hand || 'R',
    throws: player.throw_hand || 'R',
    nationality: null,
    birthDate: null,
    photo: player.photo,
    teamName: player.teams?.name || '',
    teamColor: player.teams?.color || '',
    teamId: player.teams?.id || player.team_id,
    hits: stats.hits,
    doubles: stats.doubles,
    triples: stats.triples,
    homeRuns: stats.homeRuns,
    rbi: stats.rbi,
    strikeouts: stats.strikeouts,
    walks: stats.walks,
    stolenBases: stats.stolenBases,
    hitByPitch: stats.hitByPitch,
    sacFlies: stats.sacFlies,
    totalHits: stats.totalHits,
    avg: stats.avg,
    slg: stats.slg,
    obp: stats.obp,
    ops: stats.ops,
    atBats: stats.atBats,
    completeGames: stats.completeGames,
    shutouts: stats.shutouts,
    saves: stats.saves,
    era: stats.era,
    inningsPitched: stats.inningsPitched,
    pitcherStrikeouts: stats.pitcherStrikeouts,
    isPitcher,
    recentMatches,
  }
}

// ---------------------------------------------------------------------------
// Write operations (update team, update player)
// ---------------------------------------------------------------------------

export interface UpdateTeamInput {
  name?: string
  nickname?: string
  logo?: string
  color?: string
  stadium?: string
}

export interface UpdatePlayerInput {
  first_name?: string
  last_name?: string
  nickname?: string
  position?: string
  number?: number
  bat_hand?: string
  throw_hand?: string
  photo?: string
}

/**
 * Update a team by ID.
 * Returns the updated team row.
 */
export async function updateTeam(teamId: string, data: UpdateTeamInput): Promise<{ id: string; name: string; nickname: string; logo: string | null; color: string; stadium: string | null }> {
  const supabase = getSupabaseForApi()

  const updatePayload: Record<string, any> = {}
  if (data.name !== undefined) updatePayload.name = data.name
  if (data.nickname !== undefined) updatePayload.nickname = data.nickname
  if (data.logo !== undefined) updatePayload.logo = data.logo
  if (data.color !== undefined) updatePayload.color = data.color
  if (data.stadium !== undefined) updatePayload.stadium = data.stadium
  updatePayload.updated_at = new Date().toISOString()

  const { data: updated, error } = await supabase
    .from('teams')
    .update(updatePayload)
    .eq('id', teamId)
    .select('id, name, nickname, logo, color, stadium')
    .single()

  if (error) throw error
  if (!updated) throw new Error('Team not found')

  return updated
}

/**
 * Update a player by ID.
 * Returns the updated player row.
 */
export async function updatePlayer(playerId: string, data: UpdatePlayerInput): Promise<{ id: string; first_name: string; last_name: string; nickname: string | null; position: string; number: number | null; bat_hand: string | null; throw_hand: string | null; photo: string | null; team_id: string }> {
  const supabase = getSupabaseForApi()

  const updatePayload: Record<string, any> = {}
  if (data.first_name !== undefined) updatePayload.first_name = data.first_name
  if (data.last_name !== undefined) updatePayload.last_name = data.last_name
  if (data.nickname !== undefined) updatePayload.nickname = data.nickname
  if (data.position !== undefined) updatePayload.position = data.position
  if (data.number !== undefined) updatePayload.number = data.number
  if (data.bat_hand !== undefined) updatePayload.bat_hand = data.bat_hand
  if (data.throw_hand !== undefined) updatePayload.throw_hand = data.throw_hand
  if (data.photo !== undefined) updatePayload.photo = data.photo
  updatePayload.updated_at = new Date().toISOString()

  const { data: updated, error } = await supabase
    .from('players')
    .update(updatePayload)
    .eq('id', playerId)
    .select('id, first_name, last_name, nickname, position, number, bat_hand, throw_hand, photo, team_id')
    .single()

  if (error) throw error
  if (!updated) throw new Error('Player not found')

  return updated
}

/**
 * Get league stats.
 *
 * ALL stats are LEAGUE-WIDE (both groups combined).
 * The `group` parameter is accepted for API compatibility but ignored.
 */
export async function getLeagueStats(_group?: string): Promise<StatsData> {
  const supabase = getSupabaseForApi()

  // Get ALL league IDs — stats are league-wide, ignore group
  const allLeagueIds = await getAllLeagueIds(supabase)

  // Get ALL games across both groups
  let gamesQuery = supabase
    .from('games')
    .select('*')

  if (allLeagueIds.length > 0) {
    gamesQuery = gamesQuery.in('league_id', allLeagueIds)
  }

  const { data: games, error: gamesError } = await gamesQuery
  if (gamesError) throw gamesError

  const allGames = (games || []) as any[]
  const finishedGames = allGames.filter(g => g.status === 'finished')
  const matchesPlayed = finishedGames.length
  const totalMatches = allGames.length

  const totalRuns = finishedGames.reduce((sum: number, m: any) => sum + (m.home_score || 0) + (m.away_score || 0), 0)
  const totalHits = finishedGames.reduce((sum: number, m: any) => sum + (m.home_hits || 0) + (m.away_hits || 0), 0)
  const avgRunsPerGame = matchesPlayed > 0 ? totalRuns / matchesPlayed : 0
  const avgHitsPerGame = matchesPlayed > 0 ? totalHits / matchesPlayed : 0

  // Stats leaders — ALL from both groups
  let totalHR = 0
  let totalStrikeouts = 0
  let totalWalks = 0

  let topBattingAvg: StatsData['topBattingAvg'] = []
  let topHR: StatsData['topHR'] = []
  let topRBI: StatsData['topRBI'] = []
  let topSB: StatsData['topSB'] = []
  let topERA: StatsData['topERA'] = []
  let topStrikeoutsLeaders: StatsData['topStrikeouts'] = []
  let topSaves: StatsData['topSaves'] = []
  let runsByPosition: StatsData['runsByPosition'] = []

  try {
    // Get ALL team IDs across both groups
    const allTeamIds = await getAllTeamIds(supabase)

    // Get ALL players from both groups
    let playersQuery = supabase
      .from('players')
      .select('id, first_name, last_name, number, position, team_id, teams(id, name, color)')

    if (allTeamIds.length > 0) {
      playersQuery = playersQuery.in('team_id', allTeamIds)
    }

    const { data: allPlayers } = await playersQuery

    // Get ALL team_stats from both groups
    let teamStatsQuery = supabase
      .from('team_stats')
      .select('*')

    if (allTeamIds.length > 0) {
      teamStatsQuery = teamStatsQuery.in('team_id', allTeamIds)
    }

    const { data: allTeamStats } = await teamStatsQuery

    if (allPlayers && allTeamStats && (allTeamStats as any[]).length > 0) {
      const tsMap = new Map<string, any>()
      for (const ts of allTeamStats as any[]) tsMap.set(ts.team_id, ts)

      // Sum team totals for league stats
      totalHR = (allTeamStats as any[]).reduce((s: number, t: any) => s + (Number(t.home_runs) || 0), 0)
      totalStrikeouts = (allTeamStats as any[]).reduce((s: number, t: any) => s + (Number(t.strikeouts) || 0), 0)
      totalWalks = (allTeamStats as any[]).reduce((s: number, t: any) => s + (Number(t.walks) || 0), 0)

      // Get standings for games played
      let allStandings: any[] = []
      if (allLeagueIds.length > 0) {
        const { data: sData } = await supabase
          .from('standings')
          .select('team_id, wins, losses')
          .in('league_id', allLeagueIds)
        allStandings = sData || []
      }
      const gpMap = new Map<string, number>()
      for (const s of allStandings) {
        gpMap.set(s.team_id, (s.wins || 0) + (s.losses || 0))
      }

      const batters = (allPlayers as any[]).filter((p: any) => p.position !== 'P')
      const pitchers = (allPlayers as any[]).filter((p: any) => p.position === 'P')

      const batterStats = batters.map((p: any) => {
        const ts = tsMap.get(p.team_id)
        const gp = gpMap.get(p.team_id) || 16
        const generated = generatePlayerStatsFromTeam(p, ts, gp)
        return {
          id: p.id, firstName: p.first_name, lastName: p.last_name,
          position: p.position,
          teamName: p.teams?.name || '', teamColor: p.teams?.color || '',
          ...generated.batting,
        }
      })

      const pitcherStatsArr = pitchers.map((p: any) => {
        const ts = tsMap.get(p.team_id)
        const gp = gpMap.get(p.team_id) || 16
        const generated = generatePlayerStatsFromTeam(p, ts, gp)
        return {
          id: p.id, firstName: p.first_name, lastName: p.last_name,
          position: p.position,
          teamName: p.teams?.name || '', teamColor: p.teams?.color || '',
          ...generated.pitching,
          avg: generated.batting.avg,
        }
      })

      topBattingAvg = batterStats
        .filter(b => b.atBats >= 2)
        .sort((a, b) => b.avg - a.avg)
        .slice(0, 15)
        .map(b => ({
          id: b.id, firstName: b.firstName, lastName: b.lastName,
          teamName: b.teamName, teamColor: b.teamColor,
          avg: b.avg, homeRuns: b.homeRuns, rbi: b.rbi,
        }))

      topHR = [...batterStats]
        .sort((a, b) => b.homeRuns - a.homeRuns)
        .slice(0, 15)
        .map(b => ({
          id: b.id, firstName: b.firstName, lastName: b.lastName,
          teamName: b.teamName, teamColor: b.teamColor,
          homeRuns: b.homeRuns, rbi: b.rbi, avg: b.avg,
        }))

      topRBI = [...batterStats]
        .sort((a, b) => b.rbi - a.rbi)
        .slice(0, 15)
        .map(b => ({
          id: b.id, firstName: b.firstName, lastName: b.lastName,
          teamName: b.teamName, teamColor: b.teamColor,
          rbi: b.rbi, homeRuns: b.homeRuns, avg: b.avg,
        }))

      topSB = [...batterStats]
        .sort((a, b) => b.stolenBases - a.stolenBases)
        .slice(0, 10)
        .map(b => ({
          id: b.id, firstName: b.firstName, lastName: b.lastName,
          teamName: b.teamName, teamColor: b.teamColor,
          stolenBases: b.stolenBases,
        }))

      topERA = pitcherStatsArr
        .filter(p => p.pitcherStrikeouts > 0)
        .sort((a, b) => a.era - b.era)
        .slice(0, 10)
        .map(p => ({
          id: p.id, firstName: p.firstName, lastName: p.lastName,
          teamName: p.teamName, teamColor: p.teamColor,
          era: p.era, pitcherStrikeouts: p.pitcherStrikeouts, saves: p.saves,
        }))

      topStrikeoutsLeaders = [...pitcherStatsArr]
        .sort((a, b) => b.pitcherStrikeouts - a.pitcherStrikeouts)
        .slice(0, 10)
        .map(p => ({
          id: p.id, firstName: p.firstName, lastName: p.lastName,
          teamName: p.teamName, teamColor: p.teamColor,
          pitcherStrikeouts: p.pitcherStrikeouts, era: p.era,
        }))

      topSaves = [...pitcherStatsArr]
        .sort((a, b) => b.saves - a.saves)
        .slice(0, 10)
        .map(p => ({
          id: p.id, firstName: p.firstName, lastName: p.lastName,
          teamName: p.teamName, teamColor: p.teamColor,
          saves: p.saves,
        }))

      // Runs by position
      const positionRunMap = new Map<string, number>()
      for (const b of batterStats) {
        if (b.rbi > 0) {
          positionRunMap.set(b.position, (positionRunMap.get(b.position) || 0) + b.rbi)
        }
      }
      runsByPosition = Array.from(positionRunMap.entries())
        .map(([position, runs]) => ({ position, runs }))
        .sort((a, b) => b.runs - a.runs)
    }
  } catch {
    // team_stats might not exist
  }

  // Home vs away win %
  let homeWins = 0, awayWins = 0
  for (const m of finishedGames) {
    if ((m.home_score || 0) > (m.away_score || 0)) homeWins++
    else if ((m.away_score || 0) > (m.home_score || 0)) awayWins++
  }
  const homeWinPct = matchesPlayed > 0 ? homeWins / matchesPlayed : 0
  const awayWinPct = matchesPlayed > 0 ? awayWins / matchesPlayed : 0

  return {
    totalRuns,
    totalHits,
    totalHR,
    totalStrikeouts,
    totalWalks,
    avgRunsPerGame: parseFloat(avgRunsPerGame.toFixed(2)),
    avgHitsPerGame: parseFloat(avgHitsPerGame.toFixed(2)),
    matchesPlayed,
    totalMatches,
    topBattingAvg,
    topHR,
    topRBI,
    topSB,
    topERA,
    topStrikeouts: topStrikeoutsLeaders,
    topSaves,
    runsByPosition,
    homeWinPct: parseFloat(homeWinPct.toFixed(3)),
    awayWinPct: parseFloat(awayWinPct.toFixed(3)),
  }
}
