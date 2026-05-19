// Types for Baseball League Management

export interface TeamStanding {
  id: string
  name: string
  shortName: string
  color: string
  played: number
  won: number
  lost: number
  pct: number       // winning percentage
  runsFor: number
  runsAgainst: number
  runDiff: number
  gamesBehind: number  // GB
}

export interface TopHitter {
  id: string
  firstName: string
  lastName: string
  number: number
  position: string
  teamName: string
  teamColor: string
  homeRuns: number
  rbi: number
  avg: number
}

export interface LeagueData {
  league: { id: string; name: string; season: string }
  standings: TeamStanding[]
  topHR: TopHitter[]
  topRBI: TopHitter[]
}

export interface MatchData {
  id: string
  round: number
  date: string
  status: string
  homeScore: number   // runs
  awayScore: number
  homeHits: number
  awayHits: number
  homeErrors: number
  awayErrors: number
  innings: number
  homeTeam: { id: string; name: string; shortName: string; color: string }
  awayTeam: { id: string; name: string; shortName: string; color: string }
  events: MatchEventData[]
}

export interface MatchEventData {
  id: string
  eventType: string
  inning: number
  player: { id: string; firstName: string; lastName: string }
  teamId: string
}

export interface TeamData {
  id: string
  name: string
  shortName: string
  color: string
  playerCount: number
  won: number
  lost: number
  pct: number
  runsFor: number
  runsAgainst: number
}

export interface TeamDetail {
  id: string
  name: string
  shortName: string
  color: string
  players: PlayerData[]
  recentResults: {
    opponent: string
    opponentColor: string
    homeScore: number
    awayScore: number
    homeHits: number
    awayHits: number
    homeErrors: number
    awayErrors: number
    isHome: boolean
  }[]
  stats: {
    played: number
    won: number
    lost: number
    pct: number
    runsFor: number
    runsAgainst: number
    runDiff: number
    teamHR: number
    teamRBI: number
  }
}

export interface PlayerData {
  id: string
  firstName: string
  lastName: string
  number: number
  position: string
  bats: string
  throws: string
  nationality: string | null
  birthDate: string | null
  photo: string | null
  teamName: string
  teamColor: string
  teamId: string
  // Batter stats
  hits: number
  doubles: number
  triples: number
  homeRuns: number
  rbi: number
  strikeouts: number
  walks: number
  stolenBases: number
  hitByPitch: number
  sacFlies: number
  avg: number
  slg: number
  obp: number
  ops: number
  atBats: number
  // Pitcher stats
  completeGames: number
  shutouts: number
  saves: number
  era: number
  inningsPitched: number
  pitcherStrikeouts: number
  isPitcher: boolean
}

export interface PlayerDetail extends PlayerData {
  recentMatches: {
    matchId: string
    opponent: string
    opponentColor: string
    isHome: boolean
    events: { eventType: string; inning: number }[]
  }[]
}

export interface StatsData {
  totalRuns: number
  totalHits: number
  totalHR: number
  totalStrikeouts: number
  totalWalks: number
  avgRunsPerGame: number
  avgHitsPerGame: number
  matchesPlayed: number
  totalMatches: number
  topBattingAvg: { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; avg: number; homeRuns: number; rbi: number }[]
  topHR: { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; homeRuns: number; rbi: number; avg: number }[]
  topRBI: { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; rbi: number; homeRuns: number; avg: number }[]
  topSB: { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; stolenBases: number }[]
  topERA: { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; era: number; pitcherStrikeouts: number; saves: number }[]
  topStrikeouts: { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; pitcherStrikeouts: number; era: number }[]
  topSaves: { id: string; firstName: string; lastName: string; teamName: string; teamColor: string; saves: number }[]
  runsByPosition: { position: string; runs: number }[]
  homeWinPct: number
  awayWinPct: number
}

// Fetch helpers
async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`)
  }
  return res.json()
}

// API functions
export async function fetchLeague(): Promise<LeagueData> {
  return fetchJSON<LeagueData>('/api/league')
}

export async function fetchMatches(round?: number): Promise<MatchData[]> {
  const url = round ? `/api/matches?round=${round}` : '/api/matches'
  return fetchJSON<MatchData[]>(url)
}

export async function fetchTeams(): Promise<TeamData[]> {
  return fetchJSON<TeamData[]>('/api/teams')
}

export async function fetchTeamDetail(id: string): Promise<TeamDetail> {
  return fetchJSON<TeamDetail>(`/api/teams/${id}`)
}

export async function fetchPlayers(search?: string, position?: string): Promise<PlayerData[]> {
  const params = new URLSearchParams()
  if (search) params.set('search', search)
  if (position) params.set('position', position)
  const qs = params.toString()
  return fetchJSON<PlayerData[]>(`/api/players${qs ? `?${qs}` : ''}`)
}

export async function fetchPlayerDetail(id: string): Promise<PlayerDetail> {
  return fetchJSON<PlayerDetail>(`/api/players/${id}`)
}

export async function fetchStats(): Promise<StatsData> {
  return fetchJSON<StatsData>('/api/stats')
}
