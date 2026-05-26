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
  homeErrors: number
  awayErrors: number
  innings: number
  stadium: string | null
  round: number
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
    obp: number
    slg: number
    ops: number
    whip: number
    walks: number
    stolenBases: number
    fieldingPct: number
    errors: number
    assists: number
    doublePlays: number
    completeGames: number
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
  hasStats?: boolean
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

// ============================================
// Match Events / Statistics Registration
// ============================================

// Event types for batters
export const BATTER_EVENT_TYPES = [
  { key: 'AB', label: 'VB', fullLabel: 'Veces al Bate', icon: '🏏' },
  { key: 'H', label: 'H', fullLabel: 'Hit', icon: '⚾' },
  { key: '2B', label: '2B', fullLabel: 'Doble', icon: '📈' },
  { key: '3B', label: '3B', fullLabel: 'Triple', icon: '🚀' },
  { key: 'HR', label: 'HR', fullLabel: 'Jonrón', icon: '🔥' },
  { key: 'RBI', label: 'CI', fullLabel: 'Carrera Impulsada', icon: '🎯' },
  { key: 'R', label: 'C', fullLabel: 'Carrera Anotada', icon: '🏃' },
  { key: 'BB', label: 'BB', fullLabel: 'Base por Bolas', icon: '🚶' },
  { key: 'SO', label: 'K', fullLabel: 'Ponche', icon: '💨' },
  { key: 'SB', label: 'BR', fullLabel: 'Base Robada', icon: '⚡' },
  { key: 'HBP', label: 'BG', fullLabel: 'Bateador Golpeado', icon: '🤕' },
  { key: 'SF', label: 'SF', fullLabel: 'Fly de Sacrificio', icon: '🦅' },
] as const

// Event types for pitchers
export const PITCHER_EVENT_TYPES = [
  { key: 'IP', label: 'IP', fullLabel: 'Innings Pitched (tercios)', icon: '📐' },
  { key: 'K', label: 'K', fullLabel: 'Ponche', icon: '💨' },
  { key: 'H_ALLOWED', label: 'H', fullLabel: 'Hits Permitidos', icon: '⚾' },
  { key: 'R_ALLOWED', label: 'C', fullLabel: 'Carreras Permitidas', icon: '🔴' },
  { key: 'ER', label: 'CL', fullLabel: 'Carreras Limpias', icon: '🎯' },
  { key: 'BB_ALLOWED', label: 'BB', fullLabel: 'Bases por Bolas', icon: '🚶' },
  { key: 'HR_ALLOWED', label: 'HR', fullLabel: 'Jonrones Permitidos', icon: '🔥' },
  { key: 'W', label: 'G', fullLabel: 'Juego Ganado', icon: '✅' },
  { key: 'L', label: 'P', fullLabel: 'Juego Perdido', icon: '❌' },
  { key: 'SV', label: 'SV', fullLabel: 'Juego Salvado', icon: '🛡️' },
] as const

export interface MatchEventPlayerStats {
  playerId: string
  firstName: string
  lastName: string
  nickname: string | null
  number: number
  position: string
  teamId: string
  teamName: string
  teamNickname: string
  teamColor: string
  teamLogo: string | null
  stats: Record<string, number>
  events: {
    id: string
    eventType: string
    inning: number | null
    value: number
    description: string | null
  }[]
}

export interface MatchEventsData {
  gameId: string
  players: MatchEventPlayerStats[]
  totalEvents: number
}

export interface SaveMatchEventsInput {
  game_id: string
  events: {
    player_id: string
    event_type: string
    inning?: number | null
    value: number
    description?: string | null
  }[]
  finalize?: boolean
}

export async function fetchMatchEvents(gameId: string): Promise<MatchEventsData> {
  return fetchJSON<MatchEventsData>(`/api/match-events?game_id=${gameId}`)
}

export async function saveMatchEvents(data: SaveMatchEventsInput): Promise<{ success: boolean; message: string; eventsCount: number; gameResult?: { homeScore: number; awayScore: number; homeHits: number; awayHits: number } }> {
  const res = await fetch('/api/match-events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error al guardar estadísticas' }))
    throw new Error(err.error || 'Error al guardar estadísticas')
  }
  return res.json()
}

export async function deleteMatchEvents(gameId: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`/api/match-events?game_id=${gameId}`, { method: 'DELETE' })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error al eliminar eventos' }))
    throw new Error(err.error || 'Error al eliminar eventos')
  }
  return res.json()
}

// ============================================
// Game Management
// ============================================

export interface UpdateGameInput {
  home_score?: number
  away_score?: number
  home_hits?: number
  away_hits?: number
  home_errors?: number
  away_errors?: number
  status?: string
}

export async function updateGame(id: string, data: UpdateGameInput): Promise<any> {
  const res = await fetch(`/api/games/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error al actualizar partido' }))
    throw new Error(err.error || 'Error al actualizar partido')
  }
  return res.json()
}

// ============================================
// Career Stats Management
// ============================================

export interface UpdateCareerStatsInput {
  player_id: string
  stats: Record<string, number>
}

export async function updateCareerStats(data: UpdateCareerStatsInput): Promise<{ success: boolean; message: string; eventsCount: number }> {
  const res = await fetch('/api/career-stats', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error al actualizar estadísticas' }))
    throw new Error(err.error || 'Error al actualizar estadísticas')
  }
  return res.json()
}
