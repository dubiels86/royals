// Types for Baseball League Management - Supabase Schema

export interface TeamStanding {
  id: string
  name: string
  nickname: string
  logo: string | null
  color: string
  played: number
  won: number
  lost: number
  ties: number
  pct: number
  runsFor: number
  runsAgainst: number
  runDiff: number
  gamesBehind: number
  streak: string
  last10: string
  classification: 'clasifica' | 'comodin' | ''
}

export interface TopHitter {
  id: string
  firstName: string
  lastName: string
  number: number
  position: string
  teamName: string
  teamNickname: string
  teamColor: string
  homeRuns: number
  rbi: number
  avg: number
}

export interface LeagueData {
  groups: { id: string; name: string }[]
  standings: TeamStanding[]
  topHR: TopHitter[]
  topRBI: TopHitter[]
}

export interface MatchData {
  id: string
  date: string
  status: string
  homeScore: number
  awayScore: number
  homeHits: number
  awayHits: number
  innings: number
  stadium: string | null
  homeTeam: { id: string; name: string; nickname: string; color: string; logo: string | null }
  awayTeam: { id: string; name: string; nickname: string; color: string; logo: string | null }
}

export interface TeamData {
  id: string
  name: string
  nickname: string
  logo: string | null
  color: string
  leagueId: string
  leagueName: string
  playerCount: number
  won: number
  lost: number
  ties: number
  pct: number
  runsFor: number
  runsAgainst: number
}

export interface TeamDetail {
  id: string
  name: string
  nickname: string
  logo: string | null
  color: string
  stadium: string | null
  players: PlayerData[]
  recentResults: {
    opponent: string
    opponentColor: string
    opponentNickname: string
    homeScore: number
    awayScore: number
    homeHits: number
    awayHits: number
    isHome: boolean
    date: string
  }[]
  stats: {
    played: number
    won: number
    lost: number
    ties: number
    pct: number
    runsFor: number
    runsAgainst: number
    runDiff: number
    battingAvg: number
    homeRuns: number
    rbi: number
    era: number
    strikeouts: number
    saves: number
  }
}

export interface PlayerData {
  id: string
  firstName: string
  lastName: string
  nickname: string | null
  number: number | null
  position: string
  batHand: string
  throwHand: string
  photo: string | null
  teamName: string
  teamNickname: string
  teamColor: string
  teamId: string
  teamLogo: string | null
  // Batter stats
  avg: number
  homeRuns: number
  rbi: number
  hits: number
  doubles: number
  triples: number
  walks: number
  strikeouts: number
  stolenBases: number
  slg: number
  obp: number
  ops: number
  atBats: number
  // Pitcher stats
  era: number
  pitcherStrikeouts: number
  saves: number
  completeGames: number
  shutouts: number
  inningsPitched: number
  isPitcher: boolean
}

export interface PlayerDetail extends PlayerData {
  recentMatches: {
    matchId: string
    date: string
    opponent: string
    opponentNickname: string
    opponentColor: string
    isHome: boolean
    homeScore: number
    awayScore: number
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
export async function fetchLeague(group?: string): Promise<LeagueData> {
  const url = group ? `/api/league?group=${group}` : '/api/league'
  return fetchJSON<LeagueData>(url)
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

// Create player input type
export interface CreatePlayerInput {
  first_name: string
  last_name: string
  nickname?: string
  number?: number | null
  position?: string
  bat_hand?: string
  throw_hand?: string
  team_id: string
  photo?: string | null
}

export async function createPlayer(data: CreatePlayerInput): Promise<any> {
  const res = await fetch('/api/players', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error al crear jugador' }))
    throw new Error(err.error || 'Error al crear jugador')
  }
  return res.json()
}

export async function deletePlayer(id: string): Promise<{ message: string }> {
  const res = await fetch(`/api/players/${id}`, { method: 'DELETE' })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error al eliminar jugador' }))
    throw new Error(err.error || 'Error al eliminar jugador')
  }
  return res.json()
}
