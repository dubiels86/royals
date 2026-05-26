'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchMatches, type MatchData } from '@/lib/api'
import { useAppStore, ROYALS_TEAM_ID, ROYALS_COLOR } from '@/lib/store'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Calendar, Clock, CheckCircle2, Share2, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Image from 'next/image'

export default function CalendarioTab() {
  const { selectedRound, setSelectedRound } = useAppStore()

  const { data: matches, isLoading, error } = useQuery({
    queryKey: ['matches'],
    queryFn: () => fetchMatches(),
  })

  if (isLoading) return <CalendarioSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar calendario</div>
  if (!matches) return null

  // Filter only Royals games
  const royalsGames = matches.filter(
    (m: MatchData) => m.homeTeam.id === ROYALS_TEAM_ID || m.awayTeam.id === ROYALS_TEAM_ID
  )

  // Get unique rounds from Royals games
  const rounds = [...new Set(royalsGames.map(m => m.round))].sort((a, b) => a - b)
  const activeRound = selectedRound || rounds[0]

  const filteredGames = royalsGames.filter(m => m.round === activeRound)

  // Count W/L for finished games
  const finished = royalsGames.filter(m => m.status === 'FINISHED')
  const wins = finished.filter(m => {
    const isHome = m.homeTeam.id === ROYALS_TEAM_ID
    return isHome ? m.homeScore > m.awayScore : m.awayScore > m.homeScore
  }).length
  const losses = finished.length - wins
  const winPct = finished.length > 0 ? ((wins / finished.length) * 100).toFixed(0) : '—'

  return (
    <div className="space-y-4 pb-2 animate-in fade-in duration-300">
      {/* Record Summary — Scoreboard Style */}
      <div className="glass-card rounded-2xl p-4 gold-glow">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* W/L with scoreboard aesthetic */}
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
            {/* Win percentage separator */}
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
            {/* Mini win bar */}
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
              return (
                <button
                  key={round}
                  onClick={() => setSelectedRound(round === selectedRound ? null : round)}
                  className={`
                    relative inline-flex items-center px-4 py-1.5 rounded-full text-xs font-semibold tracking-wide transition-all duration-300 shrink-0
                    ${isActive
                      ? 'bg-[#C41E3A] text-white shadow-md shadow-[#C41E3A]/20 scale-105'
                      : 'bg-white text-slate-500 border border-slate-200 hover:text-slate-700 hover:border-slate-300'
                    }
                  `}
                >
                  <span className="relative">J{round}</span>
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
        </h3>
        <button
          onClick={() => shareCalendar(activeRound, filteredGames)}
          className="p-2 rounded-xl bg-white border border-slate-200 hover:border-[#C41E3A]/30 hover:shadow-sm transition-all duration-300 group"
          title="Compartir"
        >
          <Share2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#C41E3A] transition-colors" />
        </button>
      </div>

      {/* Match Cards */}
      <div className="space-y-3 stagger-children">
        {filteredGames.map((match) => (
          <RoyalsMatchCard key={match.id} match={match} />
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
   MATCH CARD — Scoreboard-Inspired Design
   ───────────────────────────────────────────── */

function RoyalsMatchCard({ match }: { match: MatchData }) {
  const isHome = match.homeTeam.id === ROYALS_TEAM_ID
  const opponent = isHome ? match.awayTeam : match.homeTeam
  const royalsScore = isHome ? match.homeScore : match.awayScore
  const oppScore = isHome ? match.awayScore : match.homeScore
  const isFinished = match.status === 'FINISHED'
  const isLive = match.status === 'LIVE' || match.status === 'IN_PROGRESS'
  const isScheduled = match.status === 'SCHEDULED'
  const won = isFinished && royalsScore > oppScore

  return (
    <div
      className={`
        glass-card rounded-2xl overflow-hidden transition-all duration-300 animate-slide-in
        border-l-2 border-l-[#C41E3A]
        ${won ? 'gold-glow' : ''}
        ${isLive ? 'border-l-emerald-400' : ''}
      `}
    >
      {/* Status Bar — Top Edge */}
      <div className={`
        flex items-center justify-between px-4 py-2
        ${isLive
          ? 'bg-emerald-50 border-b border-emerald-200'
          : won
            ? 'bg-emerald-50/50 border-b border-emerald-100'
            : isFinished
              ? 'bg-red-50/50 border-b border-red-100'
              : 'bg-slate-50 border-b border-slate-100'
        }
      `}>
        <div className="flex items-center gap-2">
          {isLive ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-600 text-[10px] font-bold uppercase tracking-wider">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              EN VIVO
            </span>
          ) : isFinished ? (
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
              won
                ? 'bg-emerald-100 text-emerald-600'
                : 'bg-red-100 text-red-600'
            }`}>
              <CheckCircle2 className="h-2.5 w-2.5" />
              {won ? 'Victoria' : 'Derrota'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-medium uppercase tracking-wider">
              <Clock className="h-2.5 w-2.5" />
              Programado
            </span>
          )}
          <span className="text-[10px] text-slate-400 font-medium">
            {isHome ? 'LOCAL' : 'VISITANTE'}
          </span>
        </div>
        <span className="text-[10px] text-slate-400 tabular-nums">
          {format(new Date(match.date), "d MMM · HH:mm", { locale: es })}
        </span>
      </div>

      {/* Main Content — Scoreboard Display */}
      <div className="px-4 py-3">
        {(isFinished || isLive) ? (
          /* ── Scoreboard Score Layout ── */
          <div className="flex items-center justify-between gap-3">
            {/* Team Info — Left */}
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="relative shrink-0">
                {opponent.logo ? (
                  <Image
                    src={opponent.logo}
                    alt={opponent.name}
                    width={36}
                    height={36}
                    className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200"
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold ring-1 ring-slate-200"
                    style={{ backgroundColor: opponent.color || '#333' }}
                  >
                    {(opponent.nickname || opponent.name || '?').charAt(0)}
                  </div>
                )}
                {isHome && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#C41E3A] border border-white flex items-center justify-center">
                    <span className="text-[6px] text-white">⌂</span>
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 truncate">
                  vs {opponent.nickname || opponent.name}
                </p>
                <p className="text-[10px] text-slate-400 truncate">{opponent.name}</p>
              </div>
            </div>

            {/* Score Display — Right (Scoreboard Style) */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Royals Score */}
              <div className={`
                flex flex-col items-center justify-center w-11 h-11 rounded-lg
                ${won
                  ? 'bg-emerald-50 border border-emerald-200'
                  : isLive
                    ? 'bg-emerald-50 border border-emerald-100'
                    : 'bg-red-50 border border-red-200'
                }
              `}>
                <span className={`
                  text-xl font-black leading-none tabular-nums
                  ${won ? 'text-emerald-600' : isLive ? 'text-emerald-600' : 'text-red-600'}
                `}>
                  {royalsScore}
                </span>
              </div>
              {/* Divider */}
              <span className="text-slate-300 text-xs font-light">–</span>
              {/* Opponent Score */}
              <div className="flex flex-col items-center justify-center w-11 h-11 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xl font-black leading-none tabular-nums text-slate-500">
                  {oppScore}
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* ── Scheduled Game Layout ── */
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="relative shrink-0">
                {opponent.logo ? (
                  <Image
                    src={opponent.logo}
                    alt={opponent.name}
                    width={36}
                    height={36}
                    className="w-9 h-9 rounded-full object-cover ring-1 ring-slate-200 opacity-80"
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold ring-1 ring-slate-200 opacity-80"
                    style={{ backgroundColor: opponent.color || '#333' }}
                  >
                    {(opponent.nickname || opponent.name || '?').charAt(0)}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-700 truncate">
                  vs {opponent.nickname || opponent.name}
                </p>
                <p className="text-[10px] text-slate-400 truncate">{opponent.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[#C41E3A]/50 shrink-0">
              <ChevronRight className="h-4 w-4" />
            </div>
          </div>
        )}

        {/* Hits / Errors — Bottom Detail Line */}
        {(isFinished || isLive) && (match.homeHits > 0 || match.awayHits > 0) && (
          <div className="flex items-center gap-3 mt-2.5 pt-2.5 border-t border-slate-100">
            <div className="flex items-center gap-4 text-[10px] text-slate-400 font-mono">
              <span>
                <span className="text-slate-500">H</span>{' '}
                {isHome ? match.homeHits : match.awayHits}-{isHome ? match.awayHits : match.homeHits}
              </span>
              <span>
                <span className="text-slate-500">E</span>{' '}
                {isHome ? (match.homeErrors || 0) : (match.awayErrors || 0)}-{isHome ? (match.awayErrors || 0) : (match.homeErrors || 0)}
              </span>
            </div>
            {won && (
              <span className="ml-auto text-[9px] font-bold uppercase tracking-widest text-[#C41E3A]/40">
                W
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────
   SHARE CALENDAR
   ───────────────────────────────────────────── */

function shareCalendar(round: number, matches: MatchData[]) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const title = `⚾ Jornada ${round} - Royals del Cerro`

  const matchLines = matches.map(m => {
    const isHome = m.homeTeam.id === ROYALS_TEAM_ID
    const opp = isHome ? m.awayTeam.nickname || m.awayTeam.name : m.homeTeam.nickname || m.homeTeam.name
    const date = format(new Date(m.date), "d MMM HH:mm", { locale: es })
    if (m.status === 'FINISHED' || m.status === 'LIVE') {
      const rScore = isHome ? m.homeScore : m.awayScore
      const oScore = isHome ? m.awayScore : m.homeScore
      return `Royals ${rScore} - ${oScore} ${opp} (${date})`
    }
    return `Royals vs ${opp} (${date})`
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
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="glass-card rounded-2xl overflow-hidden border-l-2 border-l-[#C41E3A]/30">
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-20 rounded bg-slate-200" />
              <Skeleton className="h-3 w-24 rounded bg-slate-200" />
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-9 w-9 rounded-full bg-slate-200" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-24 rounded bg-slate-200" />
                  <Skeleton className="h-2.5 w-16 rounded bg-slate-200" />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-11 w-11 rounded-lg bg-slate-200" />
                <Skeleton className="h-3 w-2 rounded bg-slate-200" />
                <Skeleton className="h-11 w-11 rounded-lg bg-slate-200" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
