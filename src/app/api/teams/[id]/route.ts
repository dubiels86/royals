import { supabase } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Get team
    const { data: team, error: teamError } = await supabase
      .from('teams')
      .select('id, name, nickname, logo, color, stadium, league_id')
      .eq('id', id)
      .single()

    if (teamError || !team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Get standings for this team
    const { data: standing } = await supabase
      .from('standings')
      .select('wins, losses, ties, runs_for, runs_against, streak, last10')
      .eq('team_id', id)
      .single()

    const won = standing?.wins || 0
    const lost = standing?.losses || 0
    const ties = standing?.ties || 0
    const played = won + lost + ties
    const pct = played > 0 ? parseFloat((won / played).toFixed(3)) : 0
    const runsFor = standing?.runs_for || 0
    const runsAgainst = standing?.runs_against || 0

    // Get team stats
    const { data: teamStats } = await supabase
      .from('team_stats')
      .select('*')
      .eq('team_id', id)
      .single()

    const ts = teamStats || {}
    const teamBattingAvg = parseFloat(ts.batting_average) || 0
    const teamHR = ts.home_runs || 0
    const teamRBI = ts.rbi || 0
    const teamERA = parseFloat(ts.era) || 0
    const teamK = ts.strikeouts || 0
    const teamSV = ts.saves || 0
    const teamOBP = parseFloat(ts.on_base_percentage) || 0
    const teamSLG = parseFloat(ts.slugging_percentage) || 0
    const teamOPS = teamOBP + teamSLG
    const teamWHIP = parseFloat(ts.whip) || 0
    const teamBB = ts.walks || 0
    const teamSB = ts.stolen_bases || 0
    const teamFPCT = parseFloat(ts.fielding_percentage) || 0
    const teamErrors = ts.errors || 0
    const teamAssists = ts.assists || 0
    const teamDP = ts.double_plays || 0
    const teamCG = ts.complete_games || 0

    // Get players
    const { data: players } = await supabase
      .from('players')
      .select('id, first_name, last_name, nickname, number, position, bat_hand, throw_hand, photo, team_id')
      .eq('team_id', id)
      .order('position', { ascending: true })

    // Try to get real match_events for this team's players only (more efficient)
    const playerIds = (players || []).map((p: any) => p.id)
    
    let realStatsMap = new Map<string, any>()
    
    if (playerIds.length > 0) {
      try {
        const { data: events } = await supabase
          .from('match_events')
          .select('player_id, event_type, value')
          .in('player_id', playerIds)

        if (events && events.length > 0) {
          // Group events by player
          const eventsByPlayer = new Map<string, Map<string, number>>()
          for (const event of events) {
            if (!eventsByPlayer.has(event.player_id)) {
              eventsByPlayer.set(event.player_id, new Map())
            }
            const pe = eventsByPlayer.get(event.player_id)!
            pe.set(event.event_type, (pe.get(event.event_type) || 0) + (event.value || 1))
          }

          for (const [pid, pe] of eventsByPlayer) {
            const get = (k: string) => pe.get(k) || 0
            const ab = get('AB'), h = get('H'), doubles = get('2B'), triples = get('3B'), hr = get('HR')
            const rbi = get('RBI'), bb = get('BB'), so = get('SO'), sb = get('SB')
            const hbp = get('HBP'), sf = get('SF')
            const singles = Math.max(0, h - doubles - triples - hr)
            const totalBases = singles + doubles * 2 + triples * 3 + hr * 4
            const avg = ab > 0 ? parseFloat((h / ab).toFixed(3)) : 0
            const slg = ab > 0 ? parseFloat((totalBases / ab).toFixed(3)) : 0
            const obp = (ab + bb + hbp + sf) > 0 ? parseFloat(((h + bb + hbp) / (ab + bb + hbp + sf)).toFixed(3)) : 0

            const ip = get('IP'), k = get('K'), er = get('ER'), sv = get('SV'), w = get('W')
            const ipDec = ip / 3
            const era = ipDec > 0 ? parseFloat(((er * 9) / ipDec).toFixed(2)) : 0

            realStatsMap.set(pid, {
              batterStats: { atBats: ab, hits: h, doubles, triples, homeRuns: hr, rbi, walks: bb, strikeouts: so, stolenBases: sb, avg, slg, obp, ops: parseFloat((obp + slg).toFixed(3)), hitByPitch: hbp, sacFlies: sf },
              pitcherStats: { inningsPitched: parseFloat(ipDec.toFixed(1)), strikeouts: k, era, saves: sv, completeGames: w, shutouts: 0 },
              hasRealStats: true,
            })
          }
        }
      } catch {
        // match_events might not exist or be accessible
      }
    }

    const playersWithStats = (players || []).map((player: any) => {
      const isPitcher = player.position.split(',').map((p: string) => p.trim()).includes('P')
      const realStats = realStatsMap.get(player.id)

      const emptyBatterStats = {
        avg: 0, homeRuns: 0, rbi: 0, hits: 0, doubles: 0, triples: 0,
        walks: 0, strikeouts: 0, stolenBases: 0, slg: 0, obp: 0, ops: 0, atBats: 0,
      }
      const emptyPitcherStats = {
        era: 0, pitcherStrikeouts: 0, saves: 0, completeGames: 0, shutouts: 0, inningsPitched: 0,
      }

      if (realStats?.hasRealStats) {
        const bs = realStats.batterStats
        const ps = realStats.pitcherStats

        if (isPitcher && ps) {
          return {
            id: player.id, firstName: player.first_name, lastName: player.last_name,
            nickname: player.nickname || null, number: player.number || 0, position: player.position,
            batHand: player.bat_hand || 'R', throwHand: player.throw_hand || 'R',
            photo: player.photo || null, teamName: team.name, teamNickname: team.nickname,
            teamColor: team.color, teamId: team.id, teamLogo: team.logo || null,
            ...emptyBatterStats, era: ps.era, pitcherStrikeouts: ps.strikeouts,
            saves: ps.saves, completeGames: ps.completeGames, shutouts: ps.shutouts,
            inningsPitched: ps.inningsPitched, isPitcher: true, hasStats: true,
          }
        } else if (!isPitcher && bs) {
          return {
            id: player.id, firstName: player.first_name, lastName: player.last_name,
            nickname: player.nickname || null, number: player.number || 0, position: player.position,
            batHand: player.bat_hand || 'R', throwHand: player.throw_hand || 'R',
            photo: player.photo || null, teamName: team.name, teamNickname: team.nickname,
            teamColor: team.color, teamId: team.id, teamLogo: team.logo || null,
            avg: bs.avg, homeRuns: bs.homeRuns, rbi: bs.rbi, hits: bs.hits,
            doubles: bs.doubles, triples: bs.triples, walks: bs.walks,
            strikeouts: bs.strikeouts, stolenBases: bs.stolenBases,
            slg: bs.slg, obp: bs.obp, ops: bs.ops, atBats: bs.atBats,
            ...emptyPitcherStats, isPitcher: false, hasStats: true,
          }
        }
      }

      // No real stats - return empty
      return {
        id: player.id, firstName: player.first_name, lastName: player.last_name,
        nickname: player.nickname || null, number: player.number || 0, position: player.position,
        batHand: player.bat_hand || 'R', throwHand: player.throw_hand || 'R',
        photo: player.photo || null, teamName: team.name, teamNickname: team.nickname,
        teamColor: team.color, teamId: team.id, teamLogo: team.logo || null,
        ...emptyBatterStats, ...emptyPitcherStats, isPitcher, hasStats: false,
      }
    })

    // Get recent games (home and away)
    const { data: homeGames } = await supabase
      .from('games')
      .select('id, date_time, status, home_score, away_score, home_hits, away_hits, home_team_id, away_team_id')
      .eq('home_team_id', id)
      .eq('status', 'finished')
      .order('date_time', { ascending: false })
      .limit(5)

    const { data: awayGames } = await supabase
      .from('games')
      .select('id, date_time, status, home_score, away_score, home_hits, away_hits, home_team_id, away_team_id')
      .eq('away_team_id', id)
      .eq('status', 'finished')
      .order('date_time', { ascending: false })
      .limit(5)

    const allGames = [...(homeGames || []), ...(awayGames || [])]
      .sort((a: any, b: any) => new Date(b.date_time).getTime() - new Date(a.date_time).getTime())
      .slice(0, 5)

    const opponentIds = allGames.map((g: any) => g.home_team_id === id ? g.away_team_id : g.home_team_id)
    
    let opponentMap = new Map<string, any>()
    if (opponentIds.length > 0) {
      const { data: opponentTeams } = await supabase
        .from('teams')
        .select('id, name, nickname, color')
        .in('id', opponentIds)
      for (const t of (opponentTeams || []) as any[]) {
        opponentMap.set(t.id, t)
      }
    }

    const recentResults = allGames.map((g: any) => {
      const isHome = g.home_team_id === id
      const opponentId = isHome ? g.away_team_id : g.home_team_id
      const opponent = opponentMap.get(opponentId) || { name: 'Unknown', nickname: '???', color: '#666' }
      return {
        opponent: opponent.name, opponentNickname: opponent.nickname,
        opponentColor: opponent.color, homeScore: g.home_score || 0,
        awayScore: g.away_score || 0, homeHits: g.home_hits || 0,
        awayHits: g.away_hits || 0, isHome, date: g.date_time,
      }
    })

    return NextResponse.json({
      id: team.id, name: team.name, nickname: team.nickname,
      logo: team.logo || null, color: team.color, stadium: team.stadium || null,
      players: playersWithStats, recentResults,
      stats: {
        played, won, lost, ties, pct, runsFor, runsAgainst,
        runDiff: runsFor - runsAgainst, battingAvg: teamBattingAvg,
        homeRuns: teamHR, rbi: teamRBI, era: teamERA,
        strikeouts: teamK, saves: teamSV,
        obp: teamOBP, slg: teamSLG, ops: teamOPS,
        whip: teamWHIP, walks: teamBB, stolenBases: teamSB,
        fieldingPct: teamFPCT, errors: teamErrors, assists: teamAssists,
        doublePlays: teamDP, completeGames: teamCG,
      },
    })
  } catch (error) {
    console.error('Error fetching team detail:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
