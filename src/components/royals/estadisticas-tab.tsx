'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchTeamDetail, updateCareerStats, type PlayerData, BATTER_EVENT_TYPES, PITCHER_EVENT_TYPES } from '@/lib/api'
import { ROYALS_TEAM_ID } from '@/lib/store'
import { useAuth } from '@/lib/auth-context'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  BarChart3, Flame, Target, Zap, Shield, TrendingUp,
  Swords, Eye, Sparkles, ChevronDown, ChevronUp,
  CircleDot, Award, Activity, Users, Circle,
  Pencil, Save, Loader2, X, Plus, Minus
} from 'lucide-react'
import { useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'

// Check if player is primarily a pitcher
function isPitcher(posString: string): boolean {
  return posString.split(',').map(p => p.trim()).includes('P')
}

// Get display label for position
function getPositionLabel(posString: string): string {
  const POSITION_LABELS: Record<string, string> = {
    P: 'Lanzador', C: 'Receptor',
    '1B': '1B', '2B': '2B', '3B': '3B', SS: 'SS',
    LF: 'LF', CF: 'CF', RF: 'RF', DH: 'Bateador DH', DT: 'Director Técnico',
  }
  return posString.split(',').map(p => p.trim()).map(p => POSITION_LABELS[p] || p).join(' / ')
}

export default function EstadisticasTab() {
  const { data: team, isLoading, error } = useQuery({
    queryKey: ['team', ROYALS_TEAM_ID],
    queryFn: () => fetchTeamDetail(ROYALS_TEAM_ID),
  })
  const { isAdmin } = useAuth()
  const [editingPlayer, setEditingPlayer] = useState<PlayerData | null>(null)

  if (isLoading) return <EstadisticasSkeleton />
  if (error) return <div className="p-4 text-center text-slate-400">Error al cargar estadísticas</div>
  if (!team) return null

  const players = team.players as PlayerData[]
  const batters = players.filter(p => !p.isPitcher && p.hasStats)
  const pitchers = players.filter(p => p.isPitcher && p.hasStats)
  const s = team.stats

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

      {/* ════════════════════════════════════════════
          HEADER - Estadísticas de Por Vida
          ════════════════════════════════════════════ */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-[#C41E3A]/10 flex items-center justify-center">
              <BarChart3 className="h-4 w-4 text-[#C41E3A]" />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gradient-gold tracking-tight">Estadísticas</h3>
            <p className="text-[10px] text-slate-400 -mt-0.5 font-medium tracking-wider uppercase">De por vida · Temporada 2026</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <div className="glass-card-gold rounded-full px-3 py-1 flex items-center gap-1.5">
              <Pencil className="h-3 w-3 text-[#C41E3A]" />
              <span className="text-[10px] font-bold text-[#C41E3A]">EDITAR</span>
            </div>
          )}
          <div className="glass-card-gold rounded-full px-3 py-1 flex items-center gap-1.5">
            <Activity className="h-3 w-3 text-[#C41E3A]" />
            <span className="text-xs font-bold text-[#C41E3A]">{s.played} JJ</span>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════
          RECORD BANNER - W-L record with PCT
          ════════════════════════════════════════════ */}
      <div className="glass-card rounded-2xl overflow-hidden gold-glow">
        <div className="relative p-4">
          {/* Red accent top bar */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#C41E3A] via-[#FF6B7A] to-[#C41E3A]" />

          <div className="flex items-center justify-between">
            {/* W-L */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] font-bold text-emerald-600/70 uppercase tracking-wider">G</span>
                <span className="text-2xl font-black text-emerald-600 leading-none mt-0.5">{s.won}</span>
              </div>
              <div className="flex flex-col items-center px-4 py-2 rounded-xl bg-red-50 border border-red-200">
                <span className="text-[10px] font-bold text-red-500/70 uppercase tracking-wider">P</span>
                <span className="text-2xl font-black text-red-500 leading-none mt-0.5">{s.lost}</span>
              </div>
            </div>
            {/* PCT & Games */}
            <div className="text-right">
              <div className="flex items-center gap-2 justify-end">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider">PCT</span>
                <span className="text-xl font-black text-gradient-gold">{s.pct.toFixed(3).replace(/^0/, '')}</span>
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">{s.runsFor} CA · {s.runsAgainst} CC</p>
            </div>
          </div>

          {/* Run diff bar */}
          {s.played > 0 && (
            <div className="mt-3">
              <div className="h-1.5 rounded-full overflow-hidden flex bg-slate-100">
                {(() => {
                  const total = s.runsFor + s.runsAgainst
                  const pct = total > 0 ? (s.runsFor / total) * 100 : 50
                  return (
                    <>
                      <div className="h-full rounded-l-full transition-all duration-700" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #C41E3A, #FF6B7A)' }} />
                      <div className="h-full rounded-r-full transition-all duration-700 bg-slate-200" style={{ width: `${100 - pct}%` }} />
                    </>
                  )
                })()}
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-[9px] font-bold text-[#C41E3A]">+{s.runsFor}</span>
                <span className="text-[9px] text-slate-400">DC: {s.runDiff > 0 ? '+' : ''}{s.runDiff}</span>
                <span className="text-[9px] font-bold text-slate-400">-{s.runsAgainst}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════
          BATEO - Career Batting Stats
          ════════════════════════════════════════════ */}
      <div className="space-y-3">
        <SectionHeader icon={<Swords className="h-4 w-4 text-[#C41E3A]" />} title="Bateo de Por Vida" />

        {/* Key Batting Stats - 2x3 grid */}
        <div className="grid grid-cols-3 gap-2 stagger-children">
          <CareerStatCard
            label="AVG"
            value={s.battingAvg > 0 ? s.battingAvg.toFixed(3).replace(/^0/, '') : '—'}
            icon={<TrendingUp className="h-4 w-4 text-[#C41E3A]" />}
            highlight
          />
          <CareerStatCard
            label="OBP"
            value={s.obp > 0 ? s.obp.toFixed(3).replace(/^0/, '') : '—'}
            icon={<Eye className="h-4 w-4 text-[#C41E3A]" />}
          />
          <CareerStatCard
            label="SLG"
            value={s.slg > 0 ? s.slg.toFixed(3).replace(/^0/, '') : '—'}
            icon={<Sparkles className="h-4 w-4 text-[#C41E3A]" />}
          />
          <CareerStatCard
            label="OPS"
            value={s.ops > 0 ? s.ops.toFixed(3).replace(/^0/, '') : '—'}
            icon={<Award className="h-4 w-4 text-[#C41E3A]" />}
            highlight
          />
          <CareerStatCard
            label="HR"
            value={String(s.homeRuns)}
            icon={<Flame className="h-4 w-4 text-[#C41E3A]" />}
          />
          <CareerStatCard
            label="RBI"
            value={String(s.rbi)}
            icon={<Target className="h-4 w-4 text-[#C41E3A]" />}
          />
        </div>

        {/* Secondary Batting Stats */}
        <div className="grid grid-cols-4 gap-2 stagger-children">
          <MiniStatPill label="BR" value={String(s.stolenBases)} />
          <MiniStatPill label="BB" value={String(s.walks)} />
          <MiniStatPill label="K" value={String(s.strikeouts)} />
          <MiniStatPill label="CA" value={String(s.runsFor)} />
        </div>
      </div>

      {/* ════════════════════════════════════════════
          PITCHEO - Career Pitching Stats
          ════════════════════════════════════════════ */}
      <div className="space-y-3">
        <SectionHeader icon={<Circle className="h-4 w-4 text-[#C41E3A]" />} title="Pitcheo de Por Vida" />

        {/* Key Pitching Stats - 2x3 grid */}
        <div className="grid grid-cols-3 gap-2 stagger-children">
          <CareerStatCard
            label="ERA"
            value={s.era > 0 ? s.era.toFixed(2) : '—'}
            icon={<Shield className="h-4 w-4 text-[#C41E3A]" />}
            highlight
          />
          <CareerStatCard
            label="WHIP"
            value={s.whip > 0 ? s.whip.toFixed(2) : '—'}
            icon={<CircleDot className="h-4 w-4 text-[#C41E3A]" />}
          />
          <CareerStatCard
            label="K"
            value={String(s.strikeouts)}
            icon={<Zap className="h-4 w-4 text-[#C41E3A]" />}
          />
          <CareerStatCard
            label="SV"
            value={String(s.saves)}
            icon={<Shield className="h-4 w-4 text-[#C41E3A]" />}
          />
          <CareerStatCard
            label="BB"
            value={String(s.walks)}
            icon={<Target className="h-4 w-4 text-[#C41E3A]" />}
          />
          <CareerStatCard
            label="CG"
            value={String(s.completeGames)}
            icon={<Activity className="h-4 w-4 text-[#C41E3A]" />}
          />
        </div>

        {/* Secondary Pitching Stats */}
        <div className="grid grid-cols-3 gap-2 stagger-children">
          <MiniStatPill label="CC" value={String(s.runsAgainst)} />
          <MiniStatPill label="CL" value={s.era > 0 ? String(Math.round(s.runsAgainst * s.era / (s.era + 1))) : '0'} />
          <MiniStatPill label="JC" value={String(s.completeGames)} />
        </div>
      </div>

      {/* ════════════════════════════════════════════
          DEFENSA - Career Fielding Stats
          ════════════════════════════════════════════ */}
      <div className="space-y-3">
        <SectionHeader icon={<Shield className="h-4 w-4 text-[#C41E3A]" />} title="Defensa de Por Vida" />

        <div className="glass-card rounded-2xl p-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <p className="text-2xl font-black text-gradient-gold">{s.fieldingPct > 0 ? s.fieldingPct.toFixed(3).replace(/^0/, '') : '—'}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">FCT%</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-black text-slate-700">{s.errors}</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Errores</p>
            </div>
          </div>
          <div className="mt-3 pt-3 grid grid-cols-3 gap-2" style={{ borderTop: '1px solid rgba(196,30,58,0.08)' }}>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-600">{s.assists}</p>
              <p className="text-[9px] text-slate-400 uppercase tracking-wider">Asistencias</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-600">{s.doublePlays}</p>
              <p className="text-[9px] text-slate-400 uppercase tracking-wider">Doble Play</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-600">{s.played}</p>
              <p className="text-[9px] text-slate-400 uppercase tracking-wider">Juegos</p>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════
          LÍDERES INDIVIDUALES - Player career stats
          ════════════════════════════════════════════ */}
      {hasBatterStats && (
        <div className="space-y-4">
          <SectionHeader icon="🏏" title="Líderes de Bateo" />

          {topAVG.length > 0 && (
            <StatCategoryCard
              icon={<TrendingUp className="h-4 w-4 text-[#C41E3A]" />}
              title="Mejor Promedio"
            >
              {topAVG.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.avg.toFixed(3).replace(/^0/, '')}`}
                  subtext={`${player.hits}H ${player.homeRuns}HR ${player.rbi}RBI`}
                  isAdmin={isAdmin}
                  onEdit={isAdmin ? () => setEditingPlayer(player) : undefined}
                />
              ))}
            </StatCategoryCard>
          )}

          {topHR.length > 0 && (
            <StatCategoryCard
              icon={<Flame className="h-4 w-4 text-[#C41E3A]" />}
              title="Jonrones"
            >
              {topHR.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.homeRuns}`}
                  subtext={`${player.rbi} RBI · ${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                  isAdmin={isAdmin}
                  onEdit={isAdmin ? () => setEditingPlayer(player) : undefined}
                />
              ))}
            </StatCategoryCard>
          )}

          {topRBI.length > 0 && (
            <StatCategoryCard
              icon={<Target className="h-4 w-4 text-[#C41E3A]" />}
              title="Carreras Impulsadas"
            >
              {topRBI.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.rbi}`}
                  subtext={`${player.homeRuns} HR · ${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                  isAdmin={isAdmin}
                  onEdit={isAdmin ? () => setEditingPlayer(player) : undefined}
                />
              ))}
            </StatCategoryCard>
          )}

          {topH.length > 0 && (
            <StatCategoryCard
              icon={<BarChart3 className="h-4 w-4 text-[#C41E3A]" />}
              title="Líder de Hits"
            >
              {topH.slice(0, 3).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.hits}`}
                  subtext={`${player.avg.toFixed(3).replace(/^0/, '')} AVG · ${player.doubles} 2B · ${player.triples} 3B`}
                  isAdmin={isAdmin}
                  onEdit={isAdmin ? () => setEditingPlayer(player) : undefined}
                />
              ))}
            </StatCategoryCard>
          )}

          {topSB.length > 0 && (
            <StatCategoryCard
              icon={<Zap className="h-4 w-4 text-[#C41E3A]" />}
              title="Bases Robadas"
            >
              {topSB.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.stolenBases}`}
                  subtext={`${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                  isAdmin={isAdmin}
                  onEdit={isAdmin ? () => setEditingPlayer(player) : undefined}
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
              icon={<Shield className="h-4 w-4 text-[#C41E3A]" />}
              title="Mejor Efectividad"
            >
              {topERA.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.era.toFixed(2)}`}
                  subtext={`${player.inningsPitched} IP · ${player.pitcherStrikeouts} K`}
                  isAdmin={isAdmin}
                  onEdit={isAdmin ? () => setEditingPlayer(player) : undefined}
                />
              ))}
            </StatCategoryCard>
          )}

          {topK.length > 0 && (
            <StatCategoryCard
              icon={<Zap className="h-4 w-4 text-[#C41E3A]" />}
              title="Líder de Ponches"
            >
              {topK.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.pitcherStrikeouts}`}
                  subtext={`${player.era.toFixed(2)} ERA · ${player.inningsPitched} IP`}
                  isAdmin={isAdmin}
                  onEdit={isAdmin ? () => setEditingPlayer(player) : undefined}
                />
              ))}
            </StatCategoryCard>
          )}

          {topSV.length > 0 && (
            <StatCategoryCard
              icon={<Shield className="h-4 w-4 text-[#C41E3A]" />}
              title="Juegos Salvados"
            >
              {topSV.slice(0, 5).map((player, index) => (
                <PlayerStatRow
                  key={player.id}
                  player={player}
                  index={index}
                  value={`${player.saves}`}
                  subtext={`${player.era.toFixed(2)} ERA`}
                  isAdmin={isAdmin}
                  onEdit={isAdmin ? () => setEditingPlayer(player) : undefined}
                />
              ))}
            </StatCategoryCard>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════
          ROSTER COMPLETO - All players career stats
          ════════════════════════════════════════════ */}
      <FullRosterStats players={players} isAdmin={isAdmin} onEditPlayer={setEditingPlayer} />

      {/* ════════════════════════════════════════════
          EDIT CAREER STATS DIALOG
          ════════════════════════════════════════════ */}
      <EditCareerStatsDialog
        player={editingPlayer}
        onClose={() => setEditingPlayer(null)}
      />

    </div>
  )
}

/* ──────────────────────────── Sub-components ──────────────────────────── */

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <span className="text-base">{typeof icon === 'string' ? icon : ''}</span>
      <h3 className="text-xs font-bold uppercase tracking-[0.2em] bg-gradient-to-r from-[#C41E3A] to-[#FF6B7A] bg-clip-text text-transparent">
        {title}
      </h3>
      <div className="flex-1 h-px bg-gradient-to-r from-[#C41E3A]/40 via-[#C41E3A]/10 to-transparent" />
    </div>
  )
}

function CareerStatCard({ label, value, icon, highlight }: {
  label: string
  value: string
  icon: React.ReactNode
  highlight?: boolean
}) {
  return (
    <div className={`glass-card rounded-2xl p-3 text-center relative overflow-hidden group bg-white ${highlight ? 'gold-glow' : 'shadow-sm shadow-slate-100'}`}>
      <div className="relative z-10">
        <div className="flex justify-center mb-1.5">{icon}</div>
        <p className={`text-xl font-extrabold tracking-tight ${highlight ? 'bg-gradient-to-r from-[#C41E3A] to-[#FF6B7A] bg-clip-text text-transparent' : 'text-slate-800'}`}>
          {value}
        </p>
        <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-[0.15em] font-bold">{label}</p>
      </div>
    </div>
  )
}

function MiniStatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-card rounded-xl p-2 text-center bg-white">
      <p className="text-base font-extrabold text-gradient-gold">{value}</p>
      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-[0.15em]">{label}</p>
    </div>
  )
}

function StatCategoryCard({ icon, title, children }: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100">
      {/* Category header */}
      <div className="px-4 pt-4 pb-2 flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(196,30,58,0.08)', border: '1px solid rgba(196,30,58,0.15)' }}>
          {icon}
        </div>
        <span className="text-sm font-bold text-[#C41E3A]">{title}</span>
      </div>

      {/* Player rows */}
      <div className="px-3 pb-3 stagger-children">
        {children}
      </div>
    </div>
  )
}

function PlayerStatRow({ player, index, value, subtext, isAdmin, onEdit }: {
  player: PlayerData
  index: number
  value: string
  subtext: string
  isAdmin?: boolean
  onEdit?: () => void
}) {
  const rankStyles: Record<number, { bg: string; ring: string; text: string }> = {
    0: { bg: 'linear-gradient(135deg, #E8D48B, #C9A84C)', ring: 'ring-[#C9A84C]/50', text: '#0f1f35' },
    1: { bg: 'linear-gradient(135deg, #D1D5DB, #9CA3AF)', ring: 'ring-gray-400/50', text: '#1f2937' },
    2: { bg: 'linear-gradient(135deg, #D97706, #92400E)', ring: 'ring-amber-700/50', text: '#fffbeb' },
  }

  const rank = rankStyles[index] ?? { bg: 'rgba(196,30,58,0.08)', ring: 'ring-[#C41E3A]/20', text: '#64748b' }

  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-slate-100 last:border-0 group/row">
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
          <div className="w-9 h-9 rounded-full p-[2px]" style={{ background: 'linear-gradient(135deg, #C41E3A, #FF6B7A)' }}>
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
            style={{ background: 'rgba(196,30,58,0.08)', border: '2px solid rgba(196,30,58,0.2)', color: '#C41E3A' }}
          >
            {player.firstName.charAt(0)}
          </div>
        )}
      </div>

      {/* Name + subtext */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 truncate group-hover/row:text-[#C41E3A] transition-colors duration-200">
          {player.firstName} {player.lastName}
        </p>
        <p className="text-[10px] text-slate-400 truncate">{subtext}</p>
      </div>

      {/* Value badge */}
      <div className="flex items-center gap-1.5">
        <div
          className="shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold tracking-wide bg-white border border-[#C41E3A]/15 text-[#C41E3A]"
        >
          {value}
        </div>
        {isAdmin && onEdit && (
          <button
            onClick={onEdit}
            className="shrink-0 w-7 h-7 rounded-lg bg-[#C41E3A]/8 border border-[#C41E3A]/15 flex items-center justify-center text-[#C41E3A]/60 hover:bg-[#C41E3A]/15 hover:text-[#C41E3A] transition-colors"
            title="Editar estadísticas"
          >
            <Pencil className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  )
}

/* ──────────────────────────── Full Roster Stats Table ──────────────────────────── */

function FullRosterStats({ players, isAdmin, onEditPlayer }: { players: PlayerData[]; isAdmin: boolean; onEditPlayer: (p: PlayerData) => void }) {
  const [expanded, setExpanded] = useState(false)
  const [filter, setFilter] = useState<'all' | 'batters' | 'pitchers'>('all')

  const filtered = players.filter(p => {
    if (p.position.includes('DT')) return false // Hide manager
    if (filter === 'batters') return !isPitcher(p.position)
    if (filter === 'pitchers') return isPitcher(p.position)
    return true
  })

  const displayPlayers = expanded ? filtered : filtered.slice(0, 8)

  return (
    <div className="space-y-3">
      <SectionHeader icon={<Users className="h-4 w-4 text-[#C41E3A]" />} title="Roster Completo" />

      <div className="glass-card rounded-2xl overflow-hidden">
        {/* Filter pills */}
        <div className="flex items-center gap-2 p-3 pb-0">
          {(['all', 'batters', 'pitchers'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                filter === f
                  ? 'bg-[#C41E3A] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {f === 'all' ? 'Todos' : f === 'batters' ? 'Bateadores' : 'Lanzadores'}
            </button>
          ))}
        </div>

        {/* Player list */}
        <div className="p-3 space-y-1 stagger-children">
          {displayPlayers.map(player => (
            <div
              key={player.id}
              className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-slate-50 transition-colors group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {/* Number */}
                <span className="w-6 h-6 rounded-md bg-[#C41E3A]/10 flex items-center justify-center text-[10px] font-black text-[#C41E3A] shrink-0">
                  {player.number || '-'}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {player.firstName} {player.lastName}
                  </p>
                  <p className="text-[9px] text-slate-400 truncate">{getPositionLabel(player.position)}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                <div className="text-right">
                  {player.hasStats ? (
                    isPitcher(player.position) ? (
                      <p className="text-xs font-bold text-[#C41E3A] tabular-nums">{player.era.toFixed(2)} ERA</p>
                    ) : (
                      <p className="text-xs font-bold text-[#C41E3A] tabular-nums">{player.avg.toFixed(3).replace(/^0/, '')} AVG</p>
                    )
                  ) : (
                    <p className="text-[10px] text-slate-300 italic">Sin stats</p>
                  )}
                </div>
                {isAdmin && (
                  <button
                    onClick={() => onEditPlayer(player)}
                    className="w-6 h-6 rounded-md bg-[#C41E3A]/8 border border-[#C41E3A]/15 flex items-center justify-center text-[#C41E3A]/50 hover:bg-[#C41E3A]/15 hover:text-[#C41E3A] transition-colors opacity-0 group-hover:opacity-100"
                    title="Editar estadísticas"
                  >
                    <Pencil className="h-2.5 w-2.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Expand / Collapse */}
        {filtered.length > 8 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full py-2.5 flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#C41E3A]/60 hover:text-[#C41E3A] transition-colors border-t border-slate-100"
          >
            {expanded ? (
              <>Ver menos <ChevronUp className="h-3 w-3" /></>
            ) : (
              <>Ver todos ({filtered.length}) <ChevronDown className="h-3 w-3" /></>
            )}
          </button>
        )}

        {filtered.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-xs text-slate-400">No hay jugadores para este filtro</p>
          </div>
        )}
      </div>
    </div>
  )
}

/* ──────────────────────────── Edit Career Stats Dialog ──────────────────────────── */

function EditCareerStatsDialog({ player, onClose }: { player: PlayerData | null; onClose: () => void }) {
  const queryClient = useQueryClient()

  // Build initial stats from player data - this is a factory function, not an effect
  const buildInitialStats = (p: PlayerData): Record<string, number> => {
    const isP = isPitcher(p.position)
    if (isP) {
      return {
        IP: Math.round(p.inningsPitched * 3), // Convert to thirds
        K: p.pitcherStrikeouts || 0,
        H_ALLOWED: 0,
        R_ALLOWED: 0,
        ER: 0,
        BB_ALLOWED: 0,
        HR_ALLOWED: 0,
        W: p.completeGames || 0,
        L: 0,
        SV: p.saves || 0,
        // Also include batter stats for two-way players
        AB: p.atBats || 0,
        H: p.hits || 0,
        '2B': p.doubles || 0,
        '3B': p.triples || 0,
        HR: p.homeRuns || 0,
        RBI: p.rbi || 0,
        R: 0,
        BB: p.walks || 0,
        SO: p.strikeouts || 0,
        SB: p.stolenBases || 0,
        HBP: 0,
        SF: 0,
      }
    }
    return {
      AB: p.atBats || 0,
      H: p.hits || 0,
      '2B': p.doubles || 0,
      '3B': p.triples || 0,
      HR: p.homeRuns || 0,
      RBI: p.rbi || 0,
      R: 0,
      BB: p.walks || 0,
      SO: p.strikeouts || 0,
      SB: p.stolenBases || 0,
      HBP: 0,
      SF: 0,
    }
  }

  // Use a key-based approach to reset state when player changes
  const dialogKey = player?.id || 'empty'

  return (
    <EditCareerStatsDialogInner
      key={dialogKey}
      player={player}
      onClose={onClose}
      initialStats={player ? buildInitialStats(player) : {}}
    />
  )
}

function EditCareerStatsDialogInner({ player, onClose, initialStats }: {
  player: PlayerData | null
  onClose: () => void
  initialStats: Record<string, number>
}) {
  const queryClient = useQueryClient()
  const [stats, setStats] = useState<Record<string, number>>(initialStats)

  // Initialize stats when player changes
  const isOpen = player !== null

  // When dialog closes
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose()
    }
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!player) throw new Error('No player selected')
      return updateCareerStats({
        player_id: player.id,
        stats,
      })
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Estadísticas actualizadas')
      queryClient.invalidateQueries({ queryKey: ['team'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      queryClient.invalidateQueries({ queryKey: ['league'] })
      onClose()
    },
    onError: (error: any) => {
      toast.error(error.message || 'Error al actualizar estadísticas')
    },
  })

  const updateStat = (key: string, value: number) => {
    setStats(prev => ({ ...prev, [key]: Math.max(0, value) }))
  }

  const incrementStat = (key: string) => {
    updateStat(key, (stats[key] || 0) + 1)
  }

  const decrementStat = (key: string) => {
    const current = stats[key] || 0
    if (current > 0) updateStat(key, current - 1)
  }

  if (!player) return null

  const isP = isPitcher(player.position)

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="bg-white border border-[#C41E3A]/15 text-slate-900 max-w-sm max-h-[85vh] overflow-y-auto custom-scrollbar">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #C41E3A, #8B0000)' }}>
              <Pencil className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-base font-bold">Editar Estadísticas</p>
              <p className="text-[10px] text-slate-400 font-normal">
                {player.firstName} {player.lastName} · #{player.number || '-'}
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Player info badge */}
          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="w-8 h-8 rounded-lg bg-[#C41E3A]/10 flex items-center justify-center text-[11px] font-black text-[#C41E3A]">
              {player.number || '#'}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">{player.firstName} {player.lastName}</p>
              <p className="text-[9px] text-slate-400 uppercase tracking-wider">{isP ? 'Lanzador' : getPositionLabel(player.position)}</p>
            </div>
            <div className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${isP ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'bg-[#C41E3A]/10 text-[#C41E3A] border border-[#C41E3A]/15'}`}>
              {isP ? 'P' : 'BAT'}
            </div>
          </div>

          {/* Batter stats section */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Swords className="h-3.5 w-3.5 text-[#C41E3A]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#C41E3A]">Estadísticas de Bateo</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {BATTER_EVENT_TYPES.map(et => (
                <div key={et.key} className="flex flex-col items-center p-2 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{et.label}</span>
                  <span className="text-base font-black text-slate-800 tabular-nums">{stats[et.key] || 0}</span>
                  <div className="flex items-center gap-0.5 mt-1">
                    <button
                      onClick={() => decrementStat(et.key)}
                      className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-red-500 hover:border-red-200 transition-colors"
                    >
                      <Minus className="h-2.5 w-2.5" />
                    </button>
                    <button
                      onClick={() => incrementStat(et.key)}
                      className="w-5 h-5 rounded-md bg-[#C41E3A]/10 border border-[#C41E3A]/20 flex items-center justify-center text-[#C41E3A] hover:bg-[#C41E3A]/20 transition-colors"
                    >
                      <Plus className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {/* Direct value inputs for batter stats */}
            <div className="space-y-1.5 pt-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Valores exactos</p>
              <div className="grid grid-cols-3 gap-1.5">
                {BATTER_EVENT_TYPES.map(et => (
                  <div key={et.key} className="flex items-center gap-1">
                    <label className="text-[9px] font-bold text-slate-400 w-6 shrink-0">{et.label}</label>
                    <Input
                      type="number"
                      min="0"
                      value={stats[et.key] || 0}
                      onChange={(e) => updateStat(et.key, parseInt(e.target.value) || 0)}
                      className="h-6 text-[11px] text-center font-bold px-1 py-0"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Pitcher stats section */}
          {isP && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Circle className="h-3.5 w-3.5 text-[#C41E3A]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#C41E3A]">Estadísticas de Pitcheo</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PITCHER_EVENT_TYPES.map(et => (
                  <div key={et.key} className="flex flex-col items-center p-2 rounded-lg bg-blue-50/50 border border-blue-100">
                    <span className="text-[8px] font-bold text-blue-400 uppercase tracking-wider mb-0.5">{et.label}</span>
                    <span className="text-base font-black text-slate-800 tabular-nums">{stats[et.key] || 0}</span>
                    <div className="flex items-center gap-0.5 mt-1">
                      <button
                        onClick={() => decrementStat(et.key)}
                        className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-red-500 hover:border-red-200 transition-colors"
                      >
                        <Minus className="h-2.5 w-2.5" />
                      </button>
                      <button
                        onClick={() => incrementStat(et.key)}
                        className="w-5 h-5 rounded-md bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 hover:bg-blue-500/20 transition-colors"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {/* Direct value inputs for pitcher stats */}
              <div className="space-y-1.5 pt-1">
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Valores exactos</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {PITCHER_EVENT_TYPES.map(et => (
                    <div key={et.key} className="flex items-center gap-1">
                      <label className="text-[9px] font-bold text-slate-400 w-6 shrink-0">{et.label}</label>
                      <Input
                        type="number"
                        min="0"
                        value={stats[et.key] || 0}
                        onChange={(e) => updateStat(et.key, parseInt(e.target.value) || 0)}
                        className="h-6 text-[11px] text-center font-bold px-1 py-0"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[9px] text-slate-400 mt-1">IP = tercios de entrada (5.1 IP = 16 tercios)</p>
              </div>
            </div>
          )}

          {/* Computed stats preview */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Vista previa calculada</p>
            <div className="grid grid-cols-3 gap-2">
              {(() => {
                const ab = stats['AB'] || 0
                const h = stats['H'] || 0
                const doubles = stats['2B'] || 0
                const triples = stats['3B'] || 0
                const hr = stats['HR'] || 0
                const bb = stats['BB'] || 0
                const hbp = stats['HBP'] || 0
                const sf = stats['SF'] || 0
                const singles = Math.max(0, h - doubles - triples - hr)
                const totalBases = singles + doubles * 2 + triples * 3 + hr * 4
                const avg = ab > 0 ? (h / ab).toFixed(3).replace(/^0/, '') : '—'
                const slg = ab > 0 ? (totalBases / ab).toFixed(3).replace(/^0/, '') : '—'
                const obp = (ab + bb + hbp + sf) > 0 ? ((h + bb + hbp) / (ab + bb + hbp + sf)).toFixed(3).replace(/^0/, '') : '—'
                const ops = (ab > 0 || (ab + bb + hbp + sf) > 0) ? (parseFloat(obp === '—' ? '0' : obp) + parseFloat(slg === '—' ? '0' : slg)).toFixed(3).replace(/^0/, '') : '—'

                const ip = stats['IP'] || 0
                const er = stats['ER'] || 0
                const hAllowed = stats['H_ALLOWED'] || 0
                const bbAllowed = stats['BB_ALLOWED'] || 0
                const ipDec = ip / 3
                const era = ipDec > 0 ? ((er * 9) / ipDec).toFixed(2) : '—'
                const whip = ipDec > 0 ? ((hAllowed + bbAllowed) / ipDec).toFixed(2) : '—'

                return (
                  <>
                    <ComputedStat label="AVG" value={avg} />
                    <ComputedStat label="OBP" value={obp} />
                    <ComputedStat label="SLG" value={slg} />
                    <ComputedStat label="OPS" value={ops} />
                    {isP && <ComputedStat label="ERA" value={era} />}
                    {isP && <ComputedStat label="WHIP" value={whip} />}
                    {isP && <ComputedStat label="IP" value={ipDec > 0 ? ipDec.toFixed(1) : '—'} />}
                  </>
                )
              })()}
            </div>
          </div>

          {/* Save button */}
          <div className="flex items-center gap-2">
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              className="flex-1 h-11 text-sm font-bold bg-[#C41E3A] hover:bg-[#8B0000] text-white"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Guardar Cambios
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              className="h-11 px-4 border-slate-200 text-slate-500"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <p className="text-[9px] text-slate-400 text-center">
            Los cambios reemplazan las estadísticas de por vida del jugador
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ComputedStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-sm font-black text-[#C41E3A] tabular-nums">{value}</p>
      <p className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">{label}</p>
    </div>
  )
}

/* ──────────────────────────── Skeleton ──────────────────────────── */

function EstadisticasSkeleton() {
  return (
    <div className="space-y-5 pb-4 animate-in fade-in duration-300">
      {/* Header skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Skeleton className="w-8 h-8 rounded-lg bg-slate-200" />
          <div>
            <Skeleton className="h-5 w-24 bg-slate-200" />
            <Skeleton className="h-3 w-32 mt-1 bg-slate-200" />
          </div>
        </div>
        <Skeleton className="h-7 w-16 rounded-full bg-slate-200" />
      </div>

      {/* Record banner skeleton */}
      <div className="glass-card rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-16 w-16 rounded-xl bg-slate-200" />
            <Skeleton className="h-16 w-16 rounded-xl bg-slate-200" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-8 w-20 rounded bg-slate-200" />
            <Skeleton className="h-3 w-16 rounded bg-slate-200" />
          </div>
        </div>
      </div>

      {/* Stat boxes skeleton */}
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="glass-card rounded-2xl p-3 text-center bg-white">
            <Skeleton className="h-4 w-4 mx-auto mb-1.5 rounded-md bg-slate-200" />
            <Skeleton className="h-6 w-12 mx-auto mb-1 rounded bg-slate-200" />
            <Skeleton className="h-2.5 w-8 mx-auto rounded bg-slate-200" />
          </div>
        ))}
      </div>

      {/* Category card skeleton */}
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100">
        <div className="px-4 pt-4 pb-2 flex items-center gap-2.5">
          <Skeleton className="h-7 w-7 rounded-lg bg-slate-200" />
          <Skeleton className="h-4 w-28 rounded bg-slate-200" />
        </div>
        <div className="px-3 pb-3 space-y-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 py-2.5 border-b border-slate-100">
              <Skeleton className="h-7 w-7 rounded-full bg-slate-200" />
              <Skeleton className="h-9 w-9 rounded-full bg-slate-200" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-24 rounded bg-slate-200" />
                <Skeleton className="h-2.5 w-16 rounded bg-slate-200" />
              </div>
              <Skeleton className="h-7 w-12 rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
