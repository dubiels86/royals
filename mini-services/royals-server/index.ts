import { createServer, IncomingMessage, ServerResponse } from 'http'
import { readFileSync, existsSync, statSync, readFile } from 'fs'
import { join, extname } from 'path'
import { createClient } from '@supabase/supabase-js'

const PORT = 3000
const BUILD_DIR = join(__dirname, '../../.next')
const STATIC_DIR = join(BUILD_DIR, 'standalone/.next/static')
const PUBLIC_DIR = join(__dirname, '../../public')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ckxglwyvugjgzmfxyhxv.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNreGdsd3l2dWdqZ3ptZnh5aHh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDM1MDQwMCwiZXhwIjoyMDc1OTI2NDAwfQ.G8avuXlwtdMDcaatnD8zbkhCGFOZjKYKUF3keYu5aCg'
const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false }
})

const ROYALS_TEAM_ID = 'aa4217e8-558a-43ce-9a90-d01c29ccc925'

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
}

function getContentType(path: string): string {
  const ext = extname(path)
  return MIME_TYPES[ext] || 'application/octet-stream'
}

function serveStaticFile(filePath: string, res: ServerResponse): void {
  if (!existsSync(filePath)) {
    res.writeHead(404)
    res.end('Not found')
    return
  }
  
  const contentType = getContentType(filePath)
  readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500)
      res.end('Server error')
      return
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': filePath.includes('/static/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    })
    res.end(data)
  })
}

// API Handlers
async function handleLeague(_req: IncomingMessage, res: ServerResponse) {
  try {
    const { data: leagues } = await supabase.from('leagues').select('id, name').order('name')
    const targetLeagueId = leagues?.[0]?.id || ''

    const { data: standings } = await supabase
      .from('standings')
      .select('id, wins, losses, ties, runs_for, runs_against, streak, last10, season, team_id, league_id')
      .eq('league_id', targetLeagueId)

    const teamIds = (standings || []).map((s: any) => s.team_id)
    const { data: teams } = await supabase.from('teams').select('id, name, nickname, logo, color').in('id', teamIds)
    const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

    const standingsData = (standings || [])
      .map((s: any) => {
        const team = teamMap.get(s.team_id) || {}
        const won = s.wins || 0, lost = s.losses || 0, ties = s.ties || 0
        const played = won + lost + ties
        const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0
        return {
          id: team.id || s.team_id, name: team.name || '', nickname: team.nickname || '',
          logo: team.logo || null, color: team.color || '#666',
          played, won, lost, ties, pct,
          runsFor: s.runs_for || 0, runsAgainst: s.runs_against || 0,
          runDiff: (s.runs_for || 0) - (s.runs_against || 0),
          gamesBehind: 0, streak: s.streak || '-', last10: s.last10 || '-',
          classification: '' as string,
        }
      })
      .sort((a: any, b: any) => b.pct - a.pct || b.runDiff - a.runDiff)

    const leaderWins = standingsData[0]?.won || 0
    const leaderLosses = standingsData[0]?.lost || 0
    for (const team of standingsData) {
      team.gamesBehind = parseFloat(((leaderWins - team.won + (team.lost - leaderLosses)) / 2).toFixed(1))
    }
    standingsData.forEach((team: any, i: number) => {
      team.classification = i < 2 ? 'clasifica' : i < 6 ? 'comodin' : ''
    })

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ groups: leagues?.map((l: any) => ({ id: l.id, name: l.name })) || [], standings: standingsData, topHR: [], topRBI: [] }))
  } catch (error) {
    console.error('League error:', error)
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Internal server error' }))
  }
}

async function handleMatches(req: IncomingMessage, res: ServerResponse) {
  try {
    const url = new URL(req.url!, `http://localhost:${PORT}`)
    const roundParam = url.searchParams.get('round')

    let query = supabase
      .from('games')
      .select('id, date_time, status, home_team_id, away_team_id, home_score, away_score, home_hits, away_hits, inning, inning_half, stadium, league_id')
      .order('date_time', { ascending: true })

    const { data: games } = await query

    if (!games || games.length === 0) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify([]))
      return
    }

    const teamIds = [...new Set(games.flatMap((g: any) => [g.home_team_id, g.away_team_id]))]
    const { data: teams } = await supabase.from('teams').select('id, name, nickname, color, logo').in('id', teamIds)
    const teamMap = new Map((teams || []).map((t: any) => [t.id, t]))

    const sortedGames = [...games].sort((a: any, b: any) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime())
    
    const gameRoundMap = new Map<string, number>()
    const dateGroups = new Map<string, any[]>()
    for (const g of sortedGames) {
      const dateStr = new Date(g.date_time).toISOString().split('T')[0]
      const list = dateGroups.get(dateStr) || []
      list.push(g)
      dateGroups.set(dateStr, list)
    }

    const sortedDates = [...dateGroups.keys()].sort()
    let currentRound = 1, lastDate: Date | null = null
    for (const dateStr of sortedDates) {
      const date = new Date(dateStr)
      if (lastDate && (date.getTime() - lastDate.getTime()) > 4 * 24 * 60 * 60 * 1000) currentRound++
      for (const g of dateGroups.get(dateStr) || []) gameRoundMap.set(g.id, currentRound)
      lastDate = date
    }

    const result = sortedGames.map((g: any) => {
      const homeTeam = teamMap.get(g.home_team_id) || { id: g.home_team_id, name: 'Unknown', nickname: '???', color: '#666', logo: null }
      const awayTeam = teamMap.get(g.away_team_id) || { id: g.away_team_id, name: 'Unknown', nickname: '???', color: '#666', logo: null }
      return {
        id: g.id, round: gameRoundMap.get(g.id) || 1, date: g.date_time,
        status: g.status === 'finished' ? 'FINISHED' : g.status === 'live' ? 'LIVE' : 'SCHEDULED',
        homeScore: g.home_score || 0, awayScore: g.away_score || 0,
        homeHits: g.home_hits || 0, awayHits: g.away_hits || 0,
        homeErrors: 0, awayErrors: 0, innings: g.inning || 9, stadium: g.stadium || null,
        homeTeam: { id: homeTeam.id, name: homeTeam.name, nickname: homeTeam.nickname, color: homeTeam.color, logo: homeTeam.logo || null },
        awayTeam: { id: awayTeam.id, name: awayTeam.name, nickname: awayTeam.nickname, color: awayTeam.color, logo: awayTeam.logo || null },
      }
    })

    const filtered = roundParam ? result.filter((m: any) => m.round === parseInt(roundParam)) : result
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(filtered))
  } catch (error) {
    console.error('Matches error:', error)
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Internal server error' }))
  }
}

async function handleTeamDetail(teamId: string, req: IncomingMessage, res: ServerResponse) {
  try {
    const { data: team, error: teamError } = await supabase
      .from('teams').select('id, name, nickname, logo, color, stadium, league_id').eq('id', teamId).single()
    if (teamError || !team) {
      res.writeHead(404, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Team not found' }))
      return
    }

    const { data: standing } = await supabase
      .from('standings').select('wins, losses, ties, runs_for, runs_against, streak, last10').eq('team_id', teamId).single()

    const won = standing?.wins || 0, lost = standing?.losses || 0, ties = standing?.ties || 0
    const played = won + lost + ties
    const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0
    const runsFor = standing?.runs_for || 0, runsAgainst = standing?.runs_against || 0

    const { data: teamStats } = await supabase.from('team_stats').select('*').eq('team_id', teamId).single()
    const ts = teamStats || {}

    const { data: players } = await supabase
      .from('players')
      .select('id, first_name, last_name, nickname, number, position, bat_hand, throw_hand, photo, team_id')
      .eq('team_id', teamId).order('position', { ascending: true })

    // Get stats from match_events
    const playerIds = (players || []).map((p: any) => p.id)
    const { data: events } = await supabase
      .from('match_events')
      .select('player_id, event_type, value')
      .in('player_id', playerIds)

    // Compute stats per player
    const eventsByPlayer = new Map<string, Map<string, number>>()
    for (const event of events || []) {
      if (!eventsByPlayer.has(event.player_id)) eventsByPlayer.set(event.player_id, new Map())
      const pe = eventsByPlayer.get(event.player_id)!
      pe.set(event.event_type, (pe.get(event.event_type) || 0) + (event.value || 1))
    }

    const getStat = (playerEvents: Map<string, number> | undefined, key: string): number => playerEvents?.get(key) || 0

    const playersWithStats = (players || []).map((player: any) => {
      const isPitcher = player.position === 'P'
      const pe = eventsByPlayer.get(player.id)
      const hasStats = !!pe && pe.size > 0

      const ab = getStat(pe, 'AB'), h = getStat(pe, 'H'), doubles = getStat(pe, '2B'), triples = getStat(pe, '3B')
      const hr = getStat(pe, 'HR'), rbi = getStat(pe, 'RBI'), runs = getStat(pe, 'R'), bb = getStat(pe, 'BB')
      const so = getStat(pe, 'SO'), sb = getStat(pe, 'SB'), hbp = getStat(pe, 'HBP'), sf = getStat(pe, 'SF')
      const singles = Math.max(0, h - doubles - triples - hr)
      const totalBases = singles + (doubles * 2) + (triples * 3) + (hr * 4)
      const avg = ab > 0 ? parseFloat((h / ab).toFixed(3)) : 0
      const slg = ab > 0 ? parseFloat((totalBases / ab).toFixed(3)) : 0
      const obp = (ab + bb + hbp + sf) > 0 ? parseFloat(((h + bb + hbp) / (ab + bb + hbp + sf)).toFixed(3)) : 0
      const ops = parseFloat((obp + slg).toFixed(3))

      const ip = getStat(pe, 'IP'), k = getStat(pe, 'K'), hAllowed = getStat(pe, 'H_ALLOWED')
      const rAllowed = getStat(pe, 'R_ALLOWED'), er = getStat(pe, 'ER'), bbAllowed = getStat(pe, 'BB_ALLOWED')
      const w = getStat(pe, 'W'), l = getStat(pe, 'L'), sv = getStat(pe, 'SV')
      const ipDecimal = ip / 3
      const era = ipDecimal > 0 ? parseFloat(((er * 9) / ipDecimal).toFixed(2)) : 0

      return {
        id: player.id, firstName: player.first_name, lastName: player.last_name,
        nickname: player.nickname || null, number: player.number || 0, position: player.position,
        batHand: player.bat_hand || 'R', throwHand: player.throw_hand || 'R',
        photo: player.photo || null, teamName: team.name, teamNickname: team.nickname,
        teamColor: team.color, teamId: team.id, teamLogo: team.logo || null,
        // Batter
        avg, homeRuns: hr, rbi, hits: h, doubles, triples, walks: bb, strikeouts: so,
        stolenBases: sb, slg, obp, ops, atBats: ab,
        // Pitcher
        era, pitcherStrikeouts: k, saves: sv, completeGames: w, shutouts: 0, inningsPitched: parseFloat(ipDecimal.toFixed(1)),
        isPitcher, hasStats,
      }
    })

    // Recent games
    const { data: homeGames } = await supabase
      .from('games').select('id, date_time, status, home_score, away_score, home_hits, away_hits, home_team_id, away_team_id')
      .eq('home_team_id', teamId).eq('status', 'finished').order('date_time', { ascending: false }).limit(5)
    const { data: awayGames } = await supabase
      .from('games').select('id, date_time, status, home_score, away_score, home_hits, away_hits, home_team_id, away_team_id')
      .eq('away_team_id', teamId).eq('status', 'finished').order('date_time', { ascending: false }).limit(5)

    const allGames = [...(homeGames || []), ...(awayGames || [])]
      .sort((a: any, b: any) => new Date(b.date_time).getTime() - new Date(a.date_time).getTime()).slice(0, 5)

    const opponentIds = allGames.map((g: any) => g.home_team_id === teamId ? g.away_team_id : g.home_team_id)
    const { data: opponentTeams } = await supabase.from('teams').select('id, name, nickname, color').in('id', opponentIds)
    const opponentMap = new Map((opponentTeams || []).map((t: any) => [t.id, t]))

    const recentResults = allGames.map((g: any) => {
      const isHome = g.home_team_id === teamId
      const oppId = isHome ? g.away_team_id : g.home_team_id
      const opp = opponentMap.get(oppId) || { name: 'Unknown', nickname: '???', color: '#666' }
      return {
        opponent: opp.name, opponentNickname: opp.nickname, opponentColor: opp.color,
        homeScore: g.home_score || 0, awayScore: g.away_score || 0,
        homeHits: g.home_hits || 0, awayHits: g.away_hits || 0, isHome, date: g.date_time,
      }
    })

    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      id: team.id, name: team.name, nickname: team.nickname, logo: team.logo || null,
      color: team.color, stadium: team.stadium || null, players: playersWithStats, recentResults,
      stats: {
        played, won, lost, ties, pct, runsFor, runsAgainst, runDiff: runsFor - runsAgainst,
        battingAvg: parseFloat(ts.batting_average) || 0, homeRuns: ts.home_runs || 0,
        rbi: ts.rbi || 0, era: parseFloat(ts.era) || 0, strikeouts: ts.strikeouts || 0, saves: ts.saves || 0,
      },
    }))
  } catch (error) {
    console.error('Team detail error:', error)
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Internal server error' }))
  }
}

// Main server
const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const url = new URL(req.url!, `http://localhost:${PORT}`)
  const path = url.pathname

  console.log(`${req.method} ${path}`)

  try {
    // API routes
    if (path === '/api/league') return await handleLeague(req, res)
    if (path === '/api/matches') return await handleMatches(req, res)
    if (path.startsWith('/api/teams/') && path.split('/').length === 4) {
      const teamId = path.split('/')[3]
      return await handleTeamDetail(teamId, req, res)
    }

    // Static files
    if (path.startsWith('/_next/static/')) {
      const filePath = join(BUILD_DIR, 'standalone', path)
      return serveStaticFile(filePath, res)
    }

    // Page routes - serve index.html for all non-API, non-static routes
    if (!path.startsWith('/api/')) {
      const indexPath = join(BUILD_DIR, 'server/app/index.html')
      return serveStaticFile(indexPath, res)
    }

    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Not found' }))
  } catch (error) {
    console.error('Request error:', error)
    res.writeHead(500, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Internal server error' }))
  }
})

server.listen(PORT, () => {
  console.log(`⚾ Royals del Cerro server running on http://localhost:${PORT}`)
})
