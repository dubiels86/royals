'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchMatches, type MatchData } from '@/lib/api'
import { useAppStore, ROYALS_TEAM_ID, ROYALS_COLOR } from '@/lib/store'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Calendar, Clock, CheckCircle2, Share2, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Image from 'next/image'
import { useState } from 'react'

export default function CalendarioTab() {
  const { selectedRound, setSelectedRound } = useAppStore()

  const { data: matches, isLoading, error } = useQuery({
    queryKey: ['matches'],
    queryFn: () => fetchMatches(),
  })

  if (isLoading) return <CalendarioSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar calendario</div>
  if (!matches) return null

  // ALL league games, not just Royals
  const allGames = matches as MatchData[]

  // Royals games only (for summary stats)
  const royalsGames = allGames.filter(
    (m: MatchData) => m.homeTeam.id === ROYALS_TEAM_ID || m.awayTeam.id === ROYALS_TEAM_ID
  )

  // Get unique rounds
  const rounds = [...new Set(allGames.map(m => m.round))].sort((a, b) => a - b)
  const activeRound = selectedRound || rounds[0]

  const filteredGames = allGames.filter(m => m.round === activeRound)

  // Count W/L for finished Royals games
  const finished = royalsGames.filter(m => m.status === 'FINISHED')
  const wins = finished.filter(m => {
    const isHome = m.homeTeam.id === ROYALS_TEAM_ID
    return isHome ? m.homeScore > m.awayScore : m.awayScore > m.homeScore
  }).length
  const losses = finished.length - wins
  const winPct = finished.length > 0 ? ((wins / finished.length) * 100).toFixed(0) : '—'

  // Group games by date within the round
  const gamesByDate = new Map<string, MatchData[]>()
  for (const game of filteredGames) {
    const dateStr = new Date(game.date).toISOString().split('T')[0]
    const list = gamesByDate.get(dateStr) || []
    list.push(game)
    gamesByDate.set(dateStr, list)
  }
  const sortedDates = [...gamesByDate.keys()].sort()

  return (
    <div className="space-y-4 pb-2 animate-in fade-in duration-300">
      {/* Record Summary — Scoreboard Style */}
      <div className="glass-card rounded-2xl p-4 gold-glow">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <div className="flex flex-col items-center px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] font-medium text-emerald-600/70 uppercase tracking-wider">G</span>
                <span className="text-lg font-black text-emerald-600 leading-none mt-0.5">{wins}</span>
              </div>
              <div className="flex flex-col items-center px-3 py-1.5 rounded-lg bg-red-50 border border-red-200">
                <span className="text-[10px] font-medium text-red-500/70 uppercase tracking-wider">P</span>
                <span className="text-lg font-black text-red-500 leading-none mt-0.5">{losses}</span>
              </div>
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <div className="text-center">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">PCT</span>
              <p className="text-sm font-bold text-gradient-gold">{winPct}%</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">
              {finished.length} <span className="text-slate-400">juegos</span>
            </p>
            <div className="flex gap-0.5 mt-1.5 h-1 rounded-full overflow-hidden w-20 bg-slate-100">
              {finished.length > 0 ? (
                <>
                  <div
                    className="bg-emerald-500 rounded-l-full transition-all duration-500"
                    style={{ width: `${(wins / finished.length) * 100}%` }}
                  />
                  <div
                    className="bg-red-500 rounded-r-full transition-all duration-500"
                    style={{ width: `${(losses / finished.length) * 100}%` }}
                  />
                </>
              ) : (
                <div className="bg-slate-200 w-full rounded-full" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Round Selector — Premium Pills */}
      <div className="relative">
        <ScrollArea className="w-full whitespace-nowrap custom-scrollbar">
          <div className="flex gap-2 px-1 pb-2">
            {rounds.map(round => {
              const isActive = round === activeRound
              // Check if any game in this round is a Royals game
              const hasRoyalsGame = allGames.some(m => m.round === round && (m.homeTeam.id === ROYALS_TEAM_ID || m.awayTeam.id === ROYALS_TEAM_ID))
              return (
                <button
                  key={round}
                  onClick={() => setSelectedRound(round === selectedRound ? null : round)}
                  className={`
                    relative inline-flex items-center gap-1 px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-300 shrink-0
                    ${isActive
                      ? 'bg-[#C41E3A] text-white shadow-md shadow-[#C41E3A]/20 scale-105'
                      : 'bg-white text-slate-500 border border-slate-200 hover:text-slate-700 hover:border-slate-300'
                    }
                  `}
                >
                  <span className="relative">J{round}</span>
                  {hasRoyalsGame && !isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C41E3A]" />
                  )}
                </button>
              )
            })}
          </div>
        </ScrollArea>
      </div>

      {/* Round Header */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-bold flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-[#C41E3A]/10 flex items-center justify-center">
            <Calendar className="h-3 w-3 text-[#C41E3A]" />
          </div>
          <span className="text-slate-700">Jornada</span>
          <span className="text-gradient-gold">{activeRound}</span>
          <span className="text-[10px] text-slate-400 font-normal">({filteredGames.length} partidos)</span>
        </h3>
        <button
          onClick={() => shareCalendar(activeRound, filteredGames)}
          className="p-2 rounded-xl bg-white border border-slate-200 hover:border-[#C41E3A]/30 hover:shadow-sm transition-all duration-300 group"
          title="Compartir"
        >
          <Share2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#C41E3A] transition-colors" />
        </button>
      </div>

      {/* Match Cards grouped by date */}
      <div className="space-y-4 stagger-children">
        {sortedDates.map(dateStr => (
          <DateGroup
            key={dateStr}
            date={dateStr}
            games={gamesByDate.get(dateStr) || []}
          />
        ))}
      </div>

      {filteredGames.length === 0 && (
        <div className="glass-card rounded-2xl py-12 text-center">
          <Calendar className="h-8 w-8 mx-auto text-slate-300 mb-3" />
          <p className="text-sm text-muted-foreground">No hay partidos para esta jornada</p>
        </div>
      )}
    </div>
  )
}

/* ─────────────────────────────────────────────
   DATE GROUP - Games on the same day
   ───────────────────────────────────────────── */

function DateGroup({ date, games }: { date: string; games: MatchData[] }) {
  const [expanded, setExpanded] = useState(true)

  const dateLabel = format(new Date(date + 'T12:00:00'), "EEEE d 'de' MMMM", { locale: es })
  const capitalizedLabel = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1)

  // Find the Royals game in this date group (if any)
  const royalsGame = games.find(m => m.homeTeam.id === ROYALS_TEAM_ID || m.awayTeam.id === ROYALS_TEAM_ID)

  return (
    <div className="space-y-2">
      {/* Date header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-1 py-1 group"
      >
        <div className="flex items-center gap-2">
          {royalsGame ? (
            <span className="w-2 h-2 rounded-full bg-[#C41E3A]" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-slate-300" />
          )}
          <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            {capitalizedLabel}
          </span>
          {royalsGame && (
            <span className="text-[9px] font-bold text-[#C41E3A] bg-[#C41E3A]/8 px-1.5 py-0.5 rounded-full border border-[#C41E3A]/15">
              ROYALS
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 text-slate-400">
          <span className="text-[10px] font-medium">{games.length}</span>
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </div>
      </button>

      {/* Games */}
      {expanded && (
        <div className="space-y-1.5">
          {games.map((match) => (
            <LeagueMatchCard key={match.id} match={match} />
          ))}
        </div>
      )}
    </div>
  )
}

/* ─────────────────────────────────────────────
   LEAGUE MATCH CARD — Compact full league view
   ───────────────────────────────────────────── */

function LeagueMatchCard({ match }: { match: MatchData }) {
  const isRoyalsGame = match.homeTeam.id === ROYALS_TEAM_ID || match.awayTeam.id === ROYALS_TEAM_ID
  const isHome = match.homeTeam.id === ROYALS_TEAM_ID
  const isFinished = match.status === 'FINISHED'
  const isScheduled = match.status === 'SCHEDULED'
  const isLive = match.status === 'LIVE' || match.status === 'IN_PROGRESS'

  // Determine Royals result
  let royalsResult = ''
  if (isRoyalsGame && isFinished) {
    const royalsScore = isHome ? match.homeScore : match.awayScore
    const oppScore = isHome ? match.awayScore : match.homeScore
    royalsResult = royalsScore > oppScore ? 'W' : 'L'
  }

  const gameTime = format(new Date(match.date), 'HH:mm', { locale: es })

  return (
    <div
      className={`
        rounded-xl overflow-hidden transition-all duration-300
        ${isRoyalsGame
          ? 'bg-white border border-[#C41E3A]/20 shadow-sm'
          : 'bg-white/60 border border-slate-100'
        }
        ${royalsResult === 'W' ? 'border-l-[3px] border-l-emerald-500' : ''}
        ${royalsResult === 'L' ? 'border-l-[3px] border-l-red-400' : ''}
        ${!isRoyalsGame && isFinished ? 'border-l-[3px] border-l-slate-300' : ''}
        ${!isRoyalsGame && isScheduled ? 'border-l-[3px] border-l-slate-200' : ''}
      `}
    >
      <div className="px-3 py-2.5">
        {/* Status + Time bar */}
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            {isLive ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-600 text-[9px] font-bold uppercase tracking-wider">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                EN VIVO
              </span>
            ) : isFinished ? (
              <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                royalsResult === 'W' ? 'bg-emerald-100 text-emerald-600' :
                royalsResult === 'L' ? 'bg-red-100 text-red-600' :
                'bg-slate-100 text-slate-500'
              }`}>
                {royalsResult === 'W' ? '✓ Victoria' : royalsResult === 'L' ? '✗ Derrota' : 'Final'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-50 text-slate-400 text-[9px] font-medium uppercase tracking-wider">
                <Clock className="h-2 w-2" />
                {gameTime}
              </span>
            )}
            {isRoyalsGame && (
              <span className="text-[8px] font-bold text-[#C41E3A] uppercase tracking-wider bg-[#C41E3A]/5 px-1.5 py-0.5 rounded">
                {isHome ? 'LOCAL' : 'VISITANTE'}
              </span>
            )}
          </div>
          {isScheduled && (
            <span className="text-[10px] text-slate-400 tabular-nums">{gameTime}</span>
          )}
        </div>

        {/* Teams + Score */}
        <div className="flex items-center justify-between gap-2">
          {/* Home Team */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <TeamLogo team={match.homeTeam} isRoyals={match.homeTeam.id === ROYALS_TEAM_ID} />
            <span className={`text-xs font-semibold truncate ${
              match.homeTeam.id === ROYALS_TEAM_ID ? 'text-[#C41E3A]' : 'text-slate-700'
            }`}>
              {match.homeTeam.nickname || match.homeTeam.name}
            </span>
          </div>

          {/* Score / VS */}
          {(isFinished || isLive) ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`text-sm font-black tabular-nums ${
                isRoyalsGame && isHome && royalsResult === 'W' ? 'text-emerald-600' :
                isRoyalsGame && isHome && royalsResult === 'L' ? 'text-red-500' :
                'text-slate-700'
              }`}>
                {match.homeScore}
              </span>
              <span className="text-[10px] text-slate-300">-</span>
              <span className={`text-sm font-black tabular-nums ${
                isRoyalsGame && !isHome && royalsResult === 'W' ? 'text-emerald-600' :
                isRoyalsGame && !isHome && royalsResult === 'L' ? 'text-red-500' :
                'text-slate-700'
              }`}>
                {match.awayScore}
              </span>
            </div>
          ) : (
            <span className="text-[10px] font-bold text-slate-300 shrink-0 px-2">VS</span>
          )}

          {/* Away Team */}
          <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
            <span className={`text-xs font-semibold truncate text-right ${
              match.awayTeam.id === ROYALS_TEAM_ID ? 'text-[#C41E3A]' : 'text-slate-700'
            }`}>
              {match.awayTeam.nickname || match.awayTeam.name}
            </span>
            <TeamLogo team={match.awayTeam} isRoyals={match.awayTeam.id === ROYALS_TEAM_ID} />
          </div>
        </div>

        {/* Hits line for finished games */}
        {isFinished && (match.homeHits > 0 || match.awayHits > 0) && (
          <div className="flex items-center justify-center gap-3 mt-1.5 pt-1.5 border-t border-slate-50">
            <span className="text-[9px] text-slate-400 font-mono">
              H: {match.homeHits}-{match.awayHits}
            </span>
            {(match.homeErrors > 0 || match.awayErrors > 0) && (
              <span className="text-[9px] text-slate-400 font-mono">
                E: {match.homeErrors}-{match.awayErrors}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────
   TEAM LOGO - Small team logo component
   ───────────────────────────────────────────── */

function TeamLogo({ team, isRoyals }: { team: { id: string; name: string; nickname: string; color: string; logo: string | null }; isRoyals: boolean }) {
  return (
    <div className="relative shrink-0">
      {team.logo ? (
        <Image
          src={team.logo}
          alt={team.name}
          width={24}
          height={24}
          className={`w-6 h-6 rounded-full object-cover ${isRoyals ? 'ring-1 ring-[#C41E3A]/30' : 'ring-1 ring-slate-200'}`}
        />
      ) : (
        <div
          className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-bold ${isRoyals ? 'ring-1 ring-[#C41E3A]/30' : 'ring-1 ring-slate-200'}`}
          style={{ backgroundColor: team.color || '#666' }}
        >
          {(team.nickname || team.name || '?').charAt(0)}
        </div>
      )}
    </div>
  )
}

/* ─────────────────────────────────────────────
   SHARE CALENDAR
   ───────────────────────────────────────────── */

function shareCalendar(round: number, matches: MatchData[]) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const title = `⚾ Jornada ${round} - Liga Estrellas de la Capital`

  const matchLines = matches.map(m => {
    const home = m.homeTeam.nickname || m.homeTeam.name
    const away = m.awayTeam.nickname || m.awayTeam.name
    const date = format(new Date(m.date), "d MMM HH:mm", { locale: es })
    if (m.status === 'FINISHED' || m.status === 'LIVE') {
      return `${home} ${m.homeScore} - ${m.awayScore} ${away} (${date})`
    }
    return `${home} vs ${away} (${date})`
  }).join('\n')

  const text = `${title}\n\n${matchLines}\n\n${baseUrl}`

  if (typeof navigator !== 'undefined' && navigator.share) {
    navigator.share({ title, text: matchLines, url: baseUrl }).catch(() => {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
    })
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }
}

/* ─────────────────────────────────────────────
   SKELETON — Premium Loading State
   ───────────────────────────────────────────── */

function CalendarioSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      {/* Record skeleton */}
      <div className="glass-card rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-14 rounded-lg bg-slate-200" />
          <Skeleton className="h-10 w-14 rounded-lg bg-slate-200" />
          <div className="w-px h-8 bg-slate-200" />
          <Skeleton className="h-8 w-12 rounded bg-slate-200" />
        </div>
      </div>

      {/* Round pills skeleton */}
      <div className="flex gap-2 px-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-7 w-14 rounded-full bg-slate-200" />
        ))}
      </div>

      {/* Header skeleton */}
      <div className="flex items-center justify-between px-1">
        <Skeleton className="h-4 w-28 rounded bg-slate-200" />
        <Skeleton className="h-8 w-8 rounded-xl bg-slate-200" />
      </div>

      {/* Match card skeletons */}
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="bg-white/60 rounded-xl border border-slate-100 px-3 py-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <Skeleton className="h-3 w-16 rounded bg-slate-200" />
            <Skeleton className="h-3 w-10 rounded bg-slate-200" />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-6 rounded-full bg-slate-200" />
              <Skeleton className="h-3.5 w-16 rounded bg-slate-200" />
            </div>
            <Skeleton className="h-4 w-10 rounded bg-slate-200" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-3.5 w-16 rounded bg-slate-200" />
              <Skeleton className="h-6 w-6 rounded-full bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
