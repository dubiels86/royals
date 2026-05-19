// Types
export interface TeamStanding {
  id: string
  name: string
  shortName: string
  color: string
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  goalDiff: number
  points: number
}

export interface TopScorer {
  id: string
  firstName: string
  lastName: string
  number: number
  position: string
  teamName: string
  teamColor: string
  goals: number
  assists: number
}

export interface LeagueData {
  league: {
    id: string
    name: string
    season: string
  }
  standings: TeamStanding[]
  topScorers: TopScorer[]
}

export interface MatchData {
  id: string
  round: number
  date: string
  status: string
  homeScore: number
  awayScore: number
  homeTeam: {
    id: string
    name: string
    shortName: string
    color: string
  }
  awayTeam: {
    id: string
    name: string
    shortName: string
    color: string
  }
  events: MatchEventData[]
}

export interface MatchEventData {
  id: string
  eventType: string
  minute: number
  player: {
    id: string
    firstName: string
    lastName: string
  }
  teamId: string
}

export interface TeamData {
  id: string
  name: string
  shortName: string
  color: string
  playerCount: number
  won: number
  drawn: number
  lost: number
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
    isHome: boolean
  }[]
  stats: {
    played: number
    won: number
    drawn: number
    lost: number
    goalsFor: number
    goalsAgainst: number
    cleanSheets: number
  }
}

export interface PlayerData {
  id: string
  firstName: string
  lastName: string
  number: number
  position: string
  nationality: string | null
  birthDate: string | null
  photo: string | null
  teamName: string
  teamColor: string
  teamId: string
  goals: number
  assists: number
  yellowCards: number
  redCards: number
  matchesPlayed: number
}

export interface PlayerDetail extends PlayerData {
  recentMatches: {
    matchId: string
    opponent: string
    opponentColor: string
    isHome: boolean
    goals: number
    assists: number
    yellowCards: number
    redCards: number
  }[]
}

export interface StatsData {
  totalGoals: number
  avgGoalsPerMatch: number
  matchesPlayed: number
  totalMatches: number
  topScorers: {
    id: string
    firstName: string
    lastName: string
    teamName: string
    teamColor: string
    goals: number
  }[]
  topAssists: {
    id: string
    firstName: string
    lastName: string
    teamName: string
    teamColor: string
    assists: number
  }[]
  yellowCards: number
  redCards: number
  goalsByPosition: {
    position: string
    goals: number
  }[]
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
