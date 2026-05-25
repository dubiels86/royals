'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchTeamDetail, type PlayerData } from '@/lib/api'
import { ROYALS_TEAM_ID, ROYALS_COLOR } from '@/lib/store'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { BarChart3, Flame, Target, Zap, Shield, TrendingUp } from 'lucide-react'
import Image from 'next/image'

export default function EstadisticasTab() {
  const { data: team, isLoading, error } = useQuery({
    queryKey: ['team', ROYALS_TEAM_ID],
    queryFn: () => fetchTeamDetail(ROYALS_TEAM_ID),
  })

  if (isLoading) return <EstadisticasSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar estadísticas</div>
  if (!team) return null

  const players = team.players as PlayerData[]
  const batters = players.filter(p => !p.isPitcher && p.hasStats)
  const pitchers = players.filter(p => p.isPitcher && p.hasStats)

  // Sort batters
  const topAVG = [...batters].sort((a, b) => b.avg - a.avg).filter(p => p.atBats > 0)
  const topHR = [...batters].sort((a, b) => b.homeRuns - a.homeRuns).filter(p => p.homeRuns > 0)
  const topRBI = [...batters].sort((a, b) => b.rbi - a.rbi).filter(p => p.rbi > 0)
  const topSB = [...batters].sort((a, b) => b.stolenBases - a.stolenBases).filter(p => p.stolenBases > 0)
  const topH = [...batters].sort((a, b) => b.hits - a.hits).filter(p => p.hits > 0)

  // Sort pitchers
  const topERA = [...pitchers].sort((a, b) => a.era - b.era).filter(p => p.era > 0 && p.inningsPitched > 0)
  const topK = [...pitchers].sort((a, b) => b.pitcherStrikeouts - a.pitcherStrikeouts).filter(p => p.pitcherStrikeouts > 0)
  const topSV = [...pitchers].sort((a, b) => b.saves - a.saves).filter(p => p.saves > 0)

  const hasBatterStats = batters.length > 0
  const hasPitcherStats = pitchers.length > 0

  return (
    <div className="space-y-5 pb-4 animate-slide-in">
      {/* Team Stats Overview — 2×2 glass grid */}
      <div className="grid grid-cols-2 gap-3 stagger-children">
        <div className="glass-card rounded-2xl p-4 text-center gold-glow relative overflow-hidden group">
          <div className="absolute inset-0 stadium-light opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <TrendingUp className="h-5 w-5 mx-auto mb-2 text-[#C9A84C] relative z-10" />
          <p className="text-2xl font-extrabold text-gradient-gold relative z-10 tracking-tight">
            {team.stats.battingAvg > 0 ? team.stats.battingAvg.toFixed(3).replace(/^0/, '') : '—'}
          </p>
          <p className="text-[11px] text-muted-foreground/70 mt-1 uppercase tracking-widest relative z-10">AVG Equipo</p>
        </div>

        <div className="glass-card rounded-2xl p-4 text-center relative overflow-hidden group">
          <div className="absolute inset-0 stadium-light opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <Shield className="h-5 w-5 mx-auto mb-2 text-[#C9A84C] relative z-10" />
          <p className="text-2xl font-extrabold text-gradient-gold relative z-10 tracking-tight">
            {team.stats.era > 0 ? team.stats.era.toFixed(2) : '—'}
          </p>
          <p className="text-[11px] text-muted-foreground/70 mt-1 uppercase tracking-widest relative z-10">ERA Equipo</p>
        </div>

        <div className="glass-card rounded-2xl p-4 text-center relative overflow-hidden group">
          <div className="absolute inset-0 stadium-light opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <Flame className="h-5 w-5 mx-auto mb-2 text-orange-400 relative z-10" />
          <p className="text-2xl font-extrabold text-gradient-gold relative z-10 tracking-tight">
            {team.stats.homeRuns}
          </p>
          <p className="text-[11px] text-muted-foreground/70 mt-1 uppercase tracking-widest relative z-10">Jonrones</p>
        </div>

        <div className="glass-card rounded-2xl p-4 text-center relative overflow-hidden group">
          <div className="absolute inset-0 stadium-light opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          <Target className="h-5 w-5 mx-auto mb-2 text-red-400 relative z-10" />
          <p className="text-2xl font-extrabold text-gradient-gold relative z-10 tracking-tight">
            {team.stats.strikeouts}
          </p>
          <p className="text-[11px] text-muted-foreground/70 mt-1 uppercase tracking-widest relative z-10">Ponches</p>
        </div>
      </div>

      {/* No Stats Message */}
      {!hasBatterStats && !hasPitcherStats && (
        <div className="glass-card rounded-2xl p-8 text-center gold-glow relative overflow-hidden">
          <div className="absolute inset-0 stadium-light" />
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)' }}>
              <BarChart3 className="h-8 w-8 text-[#C9A84C]" />
            </div>
            <p className="text-base font-semibold text-foreground/90">Sin estadísticas registradas</p>
            <p className="text-xs text-muted-foreground/60 mt-2 max-w-[220px] mx-auto leading-relaxed">
              Las estadísticas aparecerán cuando se registren en los partidos
            </p>
          </div>
        </div>
      )}

      {/* BATTING LEADERS */}
      {hasBatterStats && (
        <div className="space-y-4">
          <SectionHeader icon="🏏" title="Líderes de Bateo" />

          {topAVG.length > 0 && (
            <StatCategoryCard
              icon={<TrendingUp className="h-4 w-4 text-[#C9A84C]" />}
              title="Mejor Promedio"
            >
              {topAVG.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.avg.toFixed(3).replace(/^0/, '')}`}
                  subtext={`${player.hits}H ${player.homeRuns}HR ${player.rbi}RBI`}
                />
              ))}
            </StatCategoryCard>
          )}

          {topHR.length > 0 && (
            <StatCategoryCard
              icon={<Flame className="h-4 w-4 text-orange-400" />}
              title="Jonrones"
            >
              {topHR.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.homeRuns}`}
                  subtext={`${player.rbi} RBI · ${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                />
              ))}
            </StatCategoryCard>
          )}

          {topRBI.length > 0 && (
            <StatCategoryCard
              icon={<Target className="h-4 w-4 text-red-400" />}
              title="Carreras Impulsadas"
            >
              {topRBI.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.rbi}`}
                  subtext={`${player.homeRuns} HR · ${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                />
              ))}
            </StatCategoryCard>
          )}

          {topH.length > 0 && (
            <StatCategoryCard
              icon={<BarChart3 className="h-4 w-4 text-[#C9A84C]" />}
              title="Líder de Hits"
            >
              {topH.slice(0, 3).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.hits}`}
                  subtext={`${player.avg.toFixed(3).replace(/^0/, '')} AVG · ${player.doubles} 2B · ${player.triples} 3B`}
                />
              ))}
            </StatCategoryCard>
          )}

          {topSB.length > 0 && (
            <StatCategoryCard
              icon={<Zap className="h-4 w-4 text-sky-400" />}
              title="Bases Robadas"
            >
              {topSB.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.stolenBases}`}
                  subtext={`${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                />
              ))}
            </StatCategoryCard>
          )}
        </div>
      )}

      {/* PITCHING LEADERS */}
      {hasPitcherStats && (
        <div className="space-y-4">
          <SectionHeader icon="⚾" title="Líderes de Pitcheo" />

          {topERA.length > 0 && (
            <StatCategoryCard
              icon={<Shield className="h-4 w-4 text-emerald-400" />}
              title="Mejor Efectividad"
            >
              {topERA.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.era.toFixed(2)}`}
                  subtext={`${player.inningsPitched} IP · ${player.pitcherStrikeouts} K`}
                />
              ))}
            </StatCategoryCard>
          )}

          {topK.length > 0 && (
            <StatCategoryCard
              icon={<Zap className="h-4 w-4 text-red-400" />}
              title="Líder de Ponches"
            >
              {topK.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.pitcherStrikeouts}`}
                  subtext={`${player.era.toFixed(2)} ERA · ${player.inningsPitched} IP`}
                />
              ))}
            </StatCategoryCard>
          )}

          {topSV.length > 0 && (
            <StatCategoryCard
              icon={<Shield className="h-4 w-4 text-purple-400" />}
              title="Juegos Salvados"
            >
              {topSV.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.saves}`}
                  subtext={`${player.era.toFixed(2)} ERA`}
                />
              ))}
            </StatCategoryCard>
          )}
        </div>
      )}
    </div>
  )
}

/* ──────────────────────────── Sub-components ──────────────────────────── */

function SectionHeader({ icon, title }: { icon: string; title: string }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <span className="text-base">{icon}</span>
      <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-gradient-gold">
        {title}
      </h3>
      <div className="flex-1 h-px bg-gradient-to-r from-[#C9A84C]/40 via-[#C9A84C]/10 to-transparent" />
    </div>
  )
}

function StatCategoryCard({ icon, title, children }: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="glass-card-gold rounded-2xl overflow-hidden">
      {/* Category header */}
      <div className="px-4 pt-4 pb-2 flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.18)' }}>
          {icon}
        </div>
        <span className="text-sm font-bold text-[#E8D48B]">{title}</span>
      </div>

      {/* Player rows */}
      <div className="px-3 pb-3 stagger-children">
        {children}
      </div>
    </div>
  )
}

function PlayerStatRow({ player, index, value, subtext }: {
  player: PlayerData
  index: number
  value: string
  subtext: string
}) {
  const rankStyles: Record<number, { bg: string; ring: string; text: string }> = {
    0: { bg: 'linear-gradient(135deg, #E8D48B, #C9A84C)', ring: 'ring-[#C9A84C]/50', text: '#0f1f35' },
    1: { bg: 'linear-gradient(135deg, #D1D5DB, #9CA3AF)', ring: 'ring-gray-400/50', text: '#1f2937' },
    2: { bg: 'linear-gradient(135deg, #D97706, #92400E)', ring: 'ring-amber-700/50', text: '#fffbeb' },
  }

  const rank = rankStyles[index] ?? { bg: 'rgba(255,255,255,0.06)', ring: 'ring-white/10', text: '#9ca3af' }

  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-white/[0.04] last:border-0 group/row">
      {/* Rank badge */}
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 shadow-lg"
        style={{ background: rank.bg, color: rank.text, boxShadow: index < 3 ? `0 0 12px ${index === 0 ? 'rgba(201,168,76,0.35)' : index === 1 ? 'rgba(156,163,175,0.25)' : 'rgba(217,119,6,0.25)'}` : 'none' }}
      >
        {index + 1}
      </div>

      {/* Player photo / avatar */}
      <div className="relative shrink-0">
        {player.photo ? (
          <div className="w-9 h-9 rounded-full p-[2px]" style={{ background: 'linear-gradient(135deg, #C9A84C, #9A7B2E)' }}>
            <Image
              src={player.photo}
              alt={player.firstName}
              width={32}
              height={32}
              className="w-full h-full rounded-full object-cover"
            />
          </div>
        ) : (
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold"
            style={{ background: 'linear-gradient(135deg, #1d3557, #2a4a7f)', border: '2px solid rgba(201,168,76,0.3)', color: '#E8D48B' }}
          >
            {player.firstName.charAt(0)}
          </div>
        )}
      </div>

      {/* Name + subtext */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground/90 truncate group-hover/row:text-[#E8D48B] transition-colors duration-200">
          {player.firstName} {player.lastName}
        </p>
        <p className="text-[10px] text-muted-foreground/50 truncate">{subtext}</p>
      </div>

      {/* Value badge */}
      <div
        className="shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold tracking-wide"
        style={{
          background: 'rgba(201,168,76,0.08)',
          border: '1px solid rgba(201,168,76,0.18)',
          color: '#E8D48B',
        }}
      >
        {value}
      </div>
    </div>
  )
}

/* ──────────────────────────── Skeleton ──────────────────────────── */

function EstadisticasSkeleton() {
  return (
    <div className="space-y-5 pb-4 animate-in fade-in duration-300">
      {/* Stat boxes skeleton */}
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-card rounded-2xl p-4 text-center">
            <Skeleton className="h-5 w-5 mx-auto mb-2 rounded-md bg-white/5" />
            <Skeleton className="h-7 w-12 mx-auto mb-1 rounded bg-white/5" />
            <Skeleton className="h-3 w-16 mx-auto rounded bg-white/5" />
          </div>
        ))}
      </div>

      {/* Category card skeleton */}
      <div className="glass-card-gold rounded-2xl overflow-hidden">
        <div className="px-4 pt-4 pb-2 flex items-center gap-2.5">
          <Skeleton className="h-7 w-7 rounded-lg bg-white/5" />
          <Skeleton className="h-4 w-28 rounded bg-white/5" />
        </div>
        <div className="px-3 pb-3 space-y-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 py-2.5 border-b border-white/[0.04]">
              <Skeleton className="h-7 w-7 rounded-full bg-white/5" />
              <Skeleton className="h-9 w-9 rounded-full bg-white/5" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-24 rounded bg-white/5" />
                <Skeleton className="h-2.5 w-16 rounded bg-white/5" />
              </div>
              <Skeleton className="h-7 w-12 rounded-xl bg-white/5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
