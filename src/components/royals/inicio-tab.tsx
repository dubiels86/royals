'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchTeamDetail, fetchMatches, fetchLeague, type MatchData, type TeamDetail } from '@/lib/api'
import { ROYALS_TEAM_ID, ROYALS_COLOR, ROYALS_LOGO, ROYALS_LEAGUE_ID } from '@/lib/store'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Image from 'next/image'
import { Trophy, Calendar, Users, TrendingUp, ChevronRight, MapPin, Crown } from 'lucide-react'

export default function InicioTab() {
  const { data: team, isLoading: teamLoading } = useQuery({
    queryKey: ['team', ROYALS_TEAM_ID],
    queryFn: () => fetchTeamDetail(ROYALS_TEAM_ID),
  })

  const { data: matches } = useQuery({
    queryKey: ['matches'],
    queryFn: () => fetchMatches(),
  })

  const { data: league } = useQuery({
    queryKey: ['league', ROYALS_LEAGUE_ID],
    queryFn: () => fetchLeague(ROYALS_LEAGUE_ID),
  })

  if (teamLoading) return <InicioSkeleton />
  if (!team) return <div className="p-4 text-center text-slate-500">Error al cargar datos del equipo</div>

  // Find Royals position in standings
  const royalsStanding = league?.standings?.find((s: any) => s.id === ROYALS_TEAM_ID)
  const royalsPosition = league?.standings?.findIndex((s: any) => s.id === ROYALS_TEAM_ID) ?? -1

  // Filter Royals games
  const royalsGames = (matches || []).filter(
    (m: MatchData) => m.homeTeam.id === ROYALS_TEAM_ID || m.awayTeam.id === ROYALS_TEAM_ID
  )
  const finishedGames = royalsGames.filter(m => m.status === 'FINISHED')
  const nextGames = royalsGames
    .filter(m => m.status === 'SCHEDULED')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3)

  // Calculate win streak from recent results
  const recentResults = (team.recentResults || []).slice(0, 5)

  return (
    <div className="space-y-4 pb-2 animate-in fade-in duration-300">

      {/* ════════════════════════════════════════════
          HERO BANNER - Red & White hero
          ════════════════════════════════════════════ */}
      <div className="relative overflow-hidden rounded-2xl clip-diagonal" style={{ background: 'linear-gradient(145deg, #C41E3A 0%, #8B0000 60%, #6B0000 100%)' }}>
        {/* Subtle light overlay */}
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at top center, rgba(255,255,255,0.12) 0%, transparent 60%)' }} />

        {/* Diamond pattern overlay */}
        <div className="absolute inset-0 diamond-pattern opacity-20" />

        {/* Shimmer sweep line */}
        <div className="absolute inset-0 shimmer-gold" />

        {/* Content */}
        <div className="relative p-5 flex items-center gap-4">
          {/* Logo container with white ring */}
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-2xl overflow-hidden ring-2 ring-white/40 bg-white/20 shadow-lg flex items-center justify-center gold-glow">
              <Image
                src={ROYALS_LOGO}
                alt="Royals del Cerro"
                width={72}
                height={72}
                className="w-[72px] h-[72px] rounded-xl object-cover"
              />
            </div>
            {/* Crown badge */}
            <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#C41E3A] flex items-center justify-center shadow-md ring-2 ring-white">
              <Crown className="h-3.5 w-3.5 text-white" />
            </div>
          </div>

          {/* Team info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-[10px] font-bold text-white/80 uppercase tracking-[0.15em]">Royals del Cerro</span>
            </div>
            <h2 className="text-2xl font-black text-white leading-none tracking-tight">ROYALS</h2>
            <p className="text-[11px] text-white/70 mt-1.5 flex items-center gap-1 font-medium">
              <MapPin className="h-3 w-3 text-[#C41E3A]/60" />
              Estrellas de la Capital 2026
            </p>
          </div>
        </div>

        {/* Bottom edge red-to-white line */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, transparent, #fff, transparent)' }} />
      </div>

      {/* ════════════════════════════════════════════
          RECORD CARDS - 4 stat cards with white bg + red accents
          ════════════════════════════════════════════ */}
      <div className="grid grid-cols-4 gap-2 stagger-children">
        <RecordCard label="JJ" value={team.stats.played} accent="gold" />
        <RecordCard label="G" value={team.stats.won} accent="green" />
        <RecordCard label="P" value={team.stats.lost} accent="red" />
        <RecordCard label="PCT" value={team.stats.pct.toFixed(3).replace(/^0/, '')} accent="gold" />
      </div>

      {/* ════════════════════════════════════════════
          POSITION IN LEAGUE - White card with red accents
          ════════════════════════════════════════════ */}
      {royalsStanding && (
        <div className="glass-card-gold rounded-2xl overflow-hidden gold-glow">
          {/* Header bar */}
          <div className="flex items-center justify-between p-4 pb-3">
            <h3 className="text-sm font-bold flex items-center gap-2 text-slate-800">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #C41E3A, #8B0000)' }}>
                <Trophy className="h-4 w-4 text-white" />
              </div>
              Posición en la Liga
            </h3>
            <div className="px-3 py-1 rounded-full text-[11px] font-black tracking-wide text-white" style={{ background: 'linear-gradient(135deg, #C41E3A, #8B0000)' }}>
              {royalsPosition + 1}° LUGAR
            </div>
          </div>

          {/* Runs row */}
          <div className="px-4 pb-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="text-center p-3 rounded-xl" style={{ background: 'rgba(196,30,58,0.06)', border: '1px solid rgba(196,30,58,0.12)' }}>
                <p className="text-xl font-black text-gradient-gold animate-count-up">{team.stats.runsFor}</p>
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">CA</p>
              </div>
              <div className="text-center p-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.1)' }}>
                <p className="text-xl font-black text-red-500 animate-count-up" style={{ animationDelay: '0.1s' }}>{team.stats.runsAgainst}</p>
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">CC</p>
              </div>
              <div className="text-center p-3 rounded-xl" style={{ background: team.stats.runDiff > 0 ? 'rgba(34,197,94,0.05)' : team.stats.runDiff < 0 ? 'rgba(239,68,68,0.05)' : 'rgba(100,116,139,0.05)', border: team.stats.runDiff > 0 ? '1px solid rgba(34,197,94,0.12)' : team.stats.runDiff < 0 ? '1px solid rgba(239,68,68,0.1)' : '1px solid rgba(100,116,139,0.1)' }}>
                <p className={`text-xl font-black animate-count-up ${team.stats.runDiff > 0 ? 'text-green-600' : team.stats.runDiff < 0 ? 'text-red-500' : 'text-slate-400'}`} style={{ animationDelay: '0.2s' }}>
                  {team.stats.runDiff > 0 ? '+' : ''}{team.stats.runDiff}
                </p>
                <p className={`text-[10px] font-semibold uppercase tracking-wider mt-0.5 ${team.stats.runDiff > 0 ? 'text-green-600/60' : team.stats.runDiff < 0 ? 'text-red-500/60' : 'text-slate-400'}`}>DC</p>
              </div>
            </div>
          </div>

          {/* Visual run diff bar */}
          <div className="px-4 pb-3">
            <div className="h-1.5 rounded-full overflow-hidden flex bg-slate-100">
              {(() => {
                const total = team.stats.runsFor + team.stats.runsAgainst
                const pct = total > 0 ? (team.stats.runsFor / total) * 100 : 50
                return (
                  <>
                    <div className="h-full rounded-l-full transition-all duration-700" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #C41E3A, #FF6B7A)' }} />
                    <div className="h-full rounded-r-full transition-all duration-700" style={{ width: `${100 - pct}%`, background: 'linear-gradient(90deg, #cbd5e1, #e2e8f0)' }} />
                  </>
                )
              })()}
            </div>
          </div>

          {/* Classification & streak */}
          {royalsStanding.classification && (
            <div className="mx-4 mb-4 pt-3 flex items-center gap-2" style={{ borderTop: '1px solid rgba(196,30,58,0.1)' }}>
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                royalsStanding.classification === 'clasifica'
                  ? 'text-green-700'
                  : 'text-amber-700'
              }`} style={{
                background: royalsStanding.classification === 'clasifica' ? 'rgba(34,197,94,0.1)' : 'rgba(196,30,58,0.08)',
                border: royalsStanding.classification === 'clasifica' ? '1px solid rgba(34,197,94,0.2)' : '1px solid rgba(196,30,58,0.15)'
              }}>
                {royalsStanding.classification === 'clasifica' ? '✓ Clasifica' : '⚡ Comodín'}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                {royalsStanding.streak} &middot; Ú10: {royalsStanding.last10}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════
          NEXT GAMES - Red accent left border cards
          ════════════════════════════════════════════ */}
      {nextGames.length > 0 && (
        <div className="glass-card rounded-2xl overflow-hidden">
          {/* Section header */}
          <div className="flex items-center justify-between p-4 pb-3">
            <h3 className="text-sm font-bold flex items-center gap-2 text-slate-800">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #C41E3A, #8B0000)' }}>
                <Calendar className="h-4 w-4 text-white" />
              </div>
              Próximos Juegos
            </h3>
          </div>

          {/* Games list */}
          <div className="px-4 pb-4 space-y-2 stagger-children">
            {nextGames.map((game) => {
              const isHome = game.homeTeam.id === ROYALS_TEAM_ID
              const opponent = isHome ? game.awayTeam : game.homeTeam
              return (
                <div
                  key={game.id}
                  className="flex items-center justify-between p-3 rounded-xl transition-colors"
                  style={{
                    background: '#ffffff',
                    border: '1px solid #f1f5f9',
                    borderLeftWidth: '3px',
                    borderLeftColor: '#C41E3A'
                  }}
                >
                  <div className="flex items-center gap-3">
                    {/* Opponent avatar */}
                    {opponent.logo ? (
                      <div className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-slate-200 bg-slate-50">
                        <Image src={opponent.logo} alt={opponent.name} width={36} height={36} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold ring-1 ring-slate-200" style={{ backgroundColor: opponent.color }}>
                        {(opponent.nickname || opponent.name || '?').charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-800">vs {opponent.nickname || opponent.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${
                          isHome
                            ? 'text-green-700'
                            : 'text-blue-700'
                        }`} style={{
                          background: isHome ? 'rgba(34,197,94,0.1)' : 'rgba(59,130,246,0.1)'
                        }}>
                          {isHome ? 'LOCAL' : 'VISITANTE'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {format(new Date(game.date), "d MMM, HH:mm", { locale: es })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#C41E3A]/40" />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          RECENT RESULTS - Win/loss indicator bars
          ════════════════════════════════════════════ */}
      {recentResults.length > 0 && (
        <div className="glass-card rounded-2xl overflow-hidden">
          {/* Section header */}
          <div className="flex items-center justify-between p-4 pb-3">
            <h3 className="text-sm font-bold flex items-center gap-2 text-slate-800">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #C41E3A, #8B0000)' }}>
                <TrendingUp className="h-4 w-4 text-white" />
              </div>
              Resultados Recientes
            </h3>
            {/* Win/Loss streak mini bar */}
            <div className="flex gap-0.5">
              {recentResults.map((result, idx) => {
                const royalsScore = result.isHome ? result.homeScore : result.awayScore
                const oppScore = result.isHome ? result.awayScore : result.homeScore
                const won = royalsScore > oppScore
                const tied = royalsScore === oppScore
                return (
                  <div
                    key={idx}
                    className={`w-2 h-4 rounded-sm ${won ? 'win-bar' : tied ? 'bg-slate-200' : 'loss-bar'}`}
                  />
                )
              })}
            </div>
          </div>

          {/* Results list */}
          <div className="px-4 pb-4 space-y-1 stagger-children">
            {recentResults.map((result, index) => {
              const royalsScore = result.isHome ? result.homeScore : result.awayScore
              const oppScore = result.isHome ? result.awayScore : result.homeScore
              const won = royalsScore > oppScore
              const tied = royalsScore === oppScore
              return (
                <div
                  key={index}
                  className="flex items-center justify-between py-2.5 px-3 rounded-xl transition-colors"
                  style={{ background: won ? 'rgba(34,197,94,0.05)' : tied ? 'rgba(100,116,139,0.04)' : 'rgba(239,68,68,0.05)' }}
                >
                  <div className="flex items-center gap-3">
                    {/* W/L indicator */}
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black ${
                      won ? 'win-bar text-white' : tied ? 'bg-slate-200 text-slate-500' : 'loss-bar text-white'
                    }`}>
                      {won ? 'G' : tied ? 'E' : 'P'}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-700">vs {result.opponentNickname || result.opponent}</p>
                      <p className="text-[10px] text-slate-400">
                        {result.isHome ? '🏠' : '✈️'} {result.date ? format(new Date(result.date), "d MMM", { locale: es }) : ''}
                      </p>
                    </div>
                  </div>
                  {/* Score */}
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-black tabular-nums ${won ? 'text-green-600' : tied ? 'text-slate-500' : 'text-red-500'}`}>
                      {royalsScore}
                    </span>
                    <span className="text-[10px] text-slate-300">-</span>
                    <span className={`text-sm font-black tabular-nums ${!won && !tied ? 'text-slate-600' : 'text-slate-400'}`}>
                      {oppScore}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════
          TEAM SUMMARY - Quick stats white cards
          ════════════════════════════════════════════ */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 pb-3">
          <h3 className="text-sm font-bold flex items-center gap-2 text-slate-800">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #C41E3A, #8B0000)' }}>
              <Users className="h-4 w-4 text-white" />
            </div>
            Resumen del Equipo
          </h3>
        </div>
        <div className="px-4 pb-4 grid grid-cols-2 gap-2 stagger-children">
          <MiniStat label="Jugadores" value={String(team.players.length)} icon="👥" />
          <MiniStat label="Jonrones" value={String(team.stats.homeRuns)} icon="🔥" />
          <MiniStat label="Impulsadas" value={String(team.stats.rbi)} icon="🎯" />
          <MiniStat label="ERA" value={team.stats.era > 0 ? team.stats.era.toFixed(2) : '-'} icon="⚡" />
        </div>
      </div>

    </div>
  )
}

/* ─── Sub-components ─── */

function RecordCard({ label, value, accent }: { label: string; value: string | number; accent: 'gold' | 'green' | 'red' }) {
  const accentStyles = {
    gold: {
      valueClass: 'text-[#C41E3A]',
      border: '1px solid rgba(196,30,58,0.12)',
      bg: 'rgba(196,30,58,0.04)',
      labelColor: 'text-slate-400'
    },
    green: {
      valueClass: 'text-green-600',
      border: '1px solid rgba(34,197,94,0.15)',
      bg: 'rgba(34,197,94,0.04)',
      labelColor: 'text-green-600/50'
    },
    red: {
      valueClass: 'text-red-500',
      border: '1px solid rgba(239,68,68,0.15)',
      bg: 'rgba(239,68,68,0.04)',
      labelColor: 'text-red-500/50'
    }
  }
  const style = accentStyles[accent]

  return (
    <div
      className="glass-card rounded-xl p-2.5 text-center animate-count-up"
      style={{ border: style.border, background: style.bg }}
    >
      <p className={`text-xl font-black ${style.valueClass}`}>{value}</p>
      <p className={`text-[9px] font-bold uppercase tracking-[0.15em] mt-0.5 ${style.labelColor}`}>{label}</p>
    </div>
  )
}

function MiniStat({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="p-3 rounded-xl text-center" style={{ background: '#f8fafc', border: '1px solid #f1f5f9' }}>
      <span className="text-xs mb-1 block">{icon}</span>
      <p className="text-lg font-black text-gradient-gold">{value}</p>
      <p className="text-[9px] text-slate-400 font-semibold uppercase tracking-[0.12em] mt-0.5">{label}</p>
    </div>
  )
}

function InicioSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      {/* Hero skeleton */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-4">
          <Skeleton className="w-20 h-20 rounded-2xl bg-slate-200" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-24 bg-slate-200" />
            <Skeleton className="h-7 w-32 bg-slate-200" />
            <Skeleton className="h-3 w-36 bg-slate-200" />
          </div>
        </div>
      </div>

      {/* Record cards skeleton */}
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-card rounded-xl p-2.5 text-center">
            <Skeleton className="h-7 w-10 mx-auto bg-slate-200" />
            <Skeleton className="h-2.5 w-6 mx-auto mt-1 bg-slate-200" />
          </div>
        ))}
      </div>

      {/* Position skeleton */}
      <div className="glass-card-gold rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <Skeleton className="h-4 w-36 bg-slate-200" />
          <Skeleton className="h-6 w-16 rounded-full bg-slate-200" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="glass-card rounded-xl p-3 text-center">
              <Skeleton className="h-7 w-8 mx-auto bg-slate-200" />
              <Skeleton className="h-2 w-6 mx-auto mt-1 bg-slate-200" />
            </div>
          ))}
        </div>
      </div>

      {/* Next games skeleton */}
      <div className="glass-card rounded-2xl p-4">
        <Skeleton className="h-4 w-32 mb-3 bg-slate-200" />
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 py-2">
            <Skeleton className="w-9 h-9 rounded-full bg-slate-200" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-28 bg-slate-200" />
              <Skeleton className="h-2.5 w-20 bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
