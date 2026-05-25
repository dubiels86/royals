'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchTeamDetail, type PlayerData } from '@/lib/api'
import { ROYALS_TEAM_ID, ROYALS_COLOR } from '@/lib/store'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Users, Crown, Diamond } from 'lucide-react'
import Image from 'next/image'

// Check if player is primarily a pitcher
function isPitcher(posString: string): boolean {
  const positions = posString.split(',').map(p => p.trim())
  return positions.includes('P')
}

// Get display label for multi-position
function getPositionLabel(posString: string): string {
  const POSITION_LABELS: Record<string, string> = {
    P: 'Lanzador', C: 'Receptor',
    '1B': '1B', '2B': '2B', '3B': '3B', SS: 'SS',
    LF: 'LF', CF: 'CF', RF: 'RF', DH: 'Bateador DH', DT: 'Director Técnico',
  }
  const positions = posString.split(',').map(p => p.trim())
  return positions.map(p => POSITION_LABELS[p] || p).join(' / ')
}

// Categorize player into a primary group
function getPrimaryGroup(posString: string): string {
  const positions = posString.split(',').map(p => p.trim())
  if (positions.includes('P')) return 'pitchers'
  if (positions.includes('C') && !positions.some(p => ['1B','2B','3B','SS','LF','CF','RF','DH','P'].includes(p))) return 'catchers'
  if (positions.includes('DH') && positions.length === 1) return 'dh'
  if (positions.includes('C')) return 'catchers'
  if (positions.some(p => ['1B','2B','3B','SS'].includes(p))) return 'infield'
  if (positions.some(p => ['LF','CF','RF'].includes(p))) return 'outfield'
  if (positions.includes('DH')) return 'dh'
  if (positions.includes('DT')) return 'staff'
  return 'other'
}

export default function RosterTab() {
  const [search, setSearch] = useState('')
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerData | null>(null)

  const { data: team, isLoading, error } = useQuery({
    queryKey: ['team', ROYALS_TEAM_ID],
    queryFn: () => fetchTeamDetail(ROYALS_TEAM_ID),
  })

  if (isLoading) return <RosterSkeleton />
  if (error) return (
    <div className="glass-card rounded-2xl p-6 text-center">
      <p className="text-sm text-[#E8D48B]/60">Error al cargar roster</p>
    </div>
  )
  if (!team) return null

  const players = team.players as PlayerData[]
  const filtered = search
    ? players.filter(p =>
        `${p.firstName} ${p.lastName} ${p.nickname || ''}`.toLowerCase().includes(search.toLowerCase())
      )
    : players

  // Group by primary position
  const pitchers = filtered.filter(p => getPrimaryGroup(p.position) === 'pitchers')
  const catchers = filtered.filter(p => getPrimaryGroup(p.position) === 'catchers')
  const infielders = filtered.filter(p => getPrimaryGroup(p.position) === 'infield')
  const outfielders = filtered.filter(p => getPrimaryGroup(p.position) === 'outfield')
  const dh = filtered.filter(p => getPrimaryGroup(p.position) === 'dh')
  const staff = filtered.filter(p => getPrimaryGroup(p.position) === 'staff')

  return (
    <div className="space-y-5 pb-2 animate-in fade-in duration-300 custom-scrollbar">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-8 h-8 rounded-lg bg-[#C9A84C]/10 flex items-center justify-center">
              <Crown className="h-4 w-4 text-[#C9A84C]" />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-bold text-gradient-gold tracking-tight">Roster</h3>
            <p className="text-[10px] text-[#E8D48B]/40 -mt-0.5 font-medium tracking-wider uppercase">Royals del Cerro</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="glass-card-gold rounded-full px-3 py-1 flex items-center gap-1.5">
            <Users className="h-3 w-3 text-[#C9A84C]" />
            <span className="text-xs font-bold text-[#E8D48B]">{players.length}</span>
          </div>
          <div className="glass-card rounded-full px-3 py-1">
            <span className="text-xs font-bold">
              <span className="text-emerald-400">{team.stats.won}G</span>
              <span className="text-white/20 mx-1">-</span>
              <span className="text-red-400">{team.stats.lost}P</span>
            </span>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative group">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#C9A84C]/50 group-focus-within:text-[#C9A84C] transition-colors" />
        <input
          type="text"
          placeholder="Buscar jugador..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.04] border border-white/[0.06] text-sm text-white placeholder:text-white/25 focus:outline-none focus:ring-2 focus:ring-[#C9A84C]/30 focus:border-[#C9A84C]/30 focus:bg-white/[0.06] transition-all duration-200"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white/10 flex items-center justify-center text-white/40 hover:text-white/70 hover:bg-white/15 transition-colors"
          >
            <span className="text-xs leading-none">&times;</span>
          </button>
        )}
      </div>

      {/* Position Groups */}
      <div className="space-y-5 stagger-children">
        {pitchers.length > 0 && (
          <PositionGroup title="Lanzadores" icon="⚾" players={pitchers} onSelect={setSelectedPlayer} />
        )}
        {catchers.length > 0 && (
          <PositionGroup title="Receptores" icon="🧤" players={catchers} onSelect={setSelectedPlayer} />
        )}
        {infielders.length > 0 && (
          <PositionGroup title="Cuadro Interior" icon="🏃" players={infielders} onSelect={setSelectedPlayer} />
        )}
        {outfielders.length > 0 && (
          <PositionGroup title="Jardineros" icon="🌿" players={outfielders} onSelect={setSelectedPlayer} />
        )}
        {dh.length > 0 && (
          <PositionGroup title="Bateador DH" icon="🏏" players={dh} onSelect={setSelectedPlayer} />
        )}
        {staff.length > 0 && (
          <PositionGroup title="Staff" icon="📋" players={staff} onSelect={setSelectedPlayer} />
        )}
      </div>

      {filtered.length === 0 && (
        <div className="glass-card rounded-2xl py-12 text-center">
          <Diamond className="h-8 w-8 text-[#C9A84C]/20 mx-auto mb-3" />
          <p className="text-sm text-[#E8D48B]/40 font-medium">No se encontraron jugadores</p>
          <p className="text-xs text-white/20 mt-1">Intenta con otro nombre</p>
        </div>
      )}

      {/* Player Detail Dialog */}
      <Dialog open={!!selectedPlayer} onOpenChange={(open) => !open && setSelectedPlayer(null)}>
        <DialogContent className="bg-[#0f1f35] border border-[#C9A84C]/20 text-white max-w-sm">
          {selectedPlayer && <PlayerDetail player={selectedPlayer} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PositionGroup({ title, icon, players, onSelect }: { title: string; icon: string; players: PlayerData[]; onSelect: (p: PlayerData) => void }) {
  return (
    <div>
      {/* Group Header */}
      <div className="flex items-center gap-3 mb-3 px-1">
        <span className="text-sm">{icon}</span>
        <div className="flex items-center gap-2 flex-1">
          <h4 className="text-xs font-bold text-[#E8D48B]/60 uppercase tracking-[0.15em]">
            {title}
          </h4>
          <span className="text-[10px] text-[#C9A84C]/30 font-bold">{players.length}</span>
          <div className="flex-1 h-px bg-gradient-to-r from-[#C9A84C]/20 via-[#C9A84C]/10 to-transparent" />
        </div>
      </div>

      {/* Player Cards */}
      <div className="space-y-2">
        {players.map((player, idx) => (
          <div
            key={player.id}
            onClick={() => onSelect(player)}
            className="glass-card rounded-xl cursor-pointer border-l-2 border-l-[#C9A84C]/30 hover:border-l-[#C9A84C]/60 hover:gold-glow transition-all duration-300 group"
            style={{ animationDelay: `${idx * 0.05}s` }}
          >
            <div className="p-3 flex items-center gap-3">
              {/* Player Photo / Avatar */}
              <div className="relative flex-shrink-0">
                {player.photo ? (
                  <Image
                    src={player.photo}
                    alt={`${player.firstName} ${player.lastName}`}
                    width={44}
                    height={44}
                    className="w-11 h-11 rounded-full object-cover ring-2 ring-[#C9A84C]/40 group-hover:ring-[#C9A84C]/70 transition-all duration-300"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold ring-2 ring-[#C9A84C]/40 group-hover:ring-[#C9A84C]/70 transition-all duration-300 bg-gradient-to-br from-[#1d3557] to-[#0f1f35]">
                    {player.number || player.firstName.charAt(0)}
                  </div>
                )}
                {/* Number badge */}
                {player.number && (
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#C9A84C] flex items-center justify-center shadow-lg shadow-[#C9A84C]/20">
                    <span className="text-[9px] font-black text-[#0a1628]">{player.number}</span>
                  </div>
                )}
              </div>

              {/* Player Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-semibold text-white/90 truncate group-hover:text-white transition-colors">
                    {player.firstName} {player.lastName}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] font-medium text-[#C9A84C]/50 tracking-wide">
                    {getPositionLabel(player.position)}
                  </span>
                  <span className="text-[6px] text-white/15">●</span>
                  <span className="text-[10px] text-white/25">
                    {player.batHand === 'L' ? 'Z' : player.batHand === 'S' ? 'A' : 'D'} / {player.throwHand === 'L' ? 'Z' : 'D'}
                  </span>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="text-right flex-shrink-0">
                {isPitcher(player.position) ? (
                  player.hasStats ? (
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-[#C9A84C] tabular-nums">{player.era.toFixed(2)}<span className="text-[9px] font-medium text-[#C9A84C]/50 ml-0.5">ERA</span></p>
                      <p className="text-[10px] text-white/30 tabular-nums">{player.pitcherStrikeouts}<span className="text-[8px] ml-0.5">K</span></p>
                    </div>
                  ) : (
                    <p className="text-[10px] text-white/15 italic">—</p>
                  )
                ) : (
                  player.hasStats ? (
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-[#C9A84C] tabular-nums">{player.avg.toFixed(3).replace(/^0/, '')}<span className="text-[9px] font-medium text-[#C9A84C]/50 ml-0.5">AVG</span></p>
                      <p className="text-[10px] text-white/30 tabular-nums">{player.homeRuns}<span className="text-[8px]">HR</span> · {player.rbi}<span className="text-[8px]">RBI</span></p>
                    </div>
                  ) : (
                    <p className="text-[10px] text-white/15 italic">—</p>
                  )
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function PlayerDetail({ player }: { player: PlayerData }) {
  const playerIsPitcher = isPitcher(player.position)

  return (
    <div className="space-y-5">
      {/* Player Header */}
      <DialogHeader>
        <DialogTitle className="flex items-center gap-4">
          <div className="relative flex-shrink-0">
            {player.photo ? (
              <Image
                src={player.photo}
                alt={player.firstName}
                width={56}
                height={56}
                className="w-14 h-14 rounded-full object-cover ring-2 ring-[#C9A84C]/50"
              />
            ) : (
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-white text-xl font-bold ring-2 ring-[#C9A84C]/50 bg-gradient-to-br from-[#1d3557] to-[#0f1f35]">
                {player.number || player.firstName.charAt(0)}
              </div>
            )}
            {player.number && (
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#C9A84C] flex items-center justify-center shadow-lg shadow-[#C9A84C]/30">
                <span className="text-[10px] font-black text-[#0a1628]">{player.number}</span>
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-white truncate">
              {player.firstName} {player.lastName}
            </p>
            {player.nickname && (
              <p className="text-xs text-[#E8D48B]/50 font-medium">&ldquo;{player.nickname}&rdquo;</p>
            )}
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-medium text-[#C9A84C]/60 tracking-wide">
                {getPositionLabel(player.position)}
              </span>
              <span className="text-[6px] text-white/15">●</span>
              <span className="text-[10px] text-white/30">
                Batea {player.batHand === 'L' ? 'Z' : player.batHand === 'S' ? 'A' : 'D'}
              </span>
              <span className="text-[6px] text-white/15">●</span>
              <span className="text-[10px] text-white/30">
                Lanza {player.throwHand === 'L' ? 'Z' : 'D'}
              </span>
            </div>
          </div>
        </DialogTitle>
      </DialogHeader>

      {/* Gold Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-[#C9A84C]/30 to-transparent" />

      {/* Stats Grid */}
      {player.hasStats ? (
        playerIsPitcher ? (
          <div className="grid grid-cols-3 gap-2">
            <StatBox label="ERA" value={player.era > 0 ? player.era.toFixed(2) : '-'} />
            <StatBox label="IP" value={player.inningsPitched > 0 ? String(player.inningsPitched) : '-'} />
            <StatBox label="K" value={String(player.pitcherStrikeouts)} />
            <StatBox label="SV" value={String(player.saves)} />
            <StatBox label="G" value={String(player.completeGames)} />
            <StatBox label="CL" value={player.era > 0 ? player.era.toFixed(2) : '-'} />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <StatBox label="AVG" value={player.avg > 0 ? player.avg.toFixed(3).replace(/^0/, '') : '-'} highlight />
            <StatBox label="HR" value={String(player.homeRuns)} />
            <StatBox label="RBI" value={String(player.rbi)} />
            <StatBox label="H" value={String(player.hits)} />
            <StatBox label="2B" value={String(player.doubles)} />
            <StatBox label="3B" value={String(player.triples)} />
            <StatBox label="BB" value={String(player.walks)} />
            <StatBox label="K" value={String(player.strikeouts)} />
            <StatBox label="SB" value={String(player.stolenBases)} />
            <StatBox label="SLG" value={player.slg > 0 ? player.slg.toFixed(3).replace(/^0/, '') : '-'} />
            <StatBox label="OBP" value={player.obp > 0 ? player.obp.toFixed(3).replace(/^0/, '') : '-'} />
            <StatBox label="OPS" value={player.ops > 0 ? player.ops.toFixed(3).replace(/^0/, '') : '-'} highlight />
          </div>
        )
      ) : (
        <div className="glass-card rounded-xl py-6 text-center">
          <Diamond className="h-5 w-5 text-[#C9A84C]/15 mx-auto mb-2" />
          <p className="text-xs text-[#E8D48B]/30">
            Sin estadísticas registradas aún
          </p>
        </div>
      )}

      {/* Bottom Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-[#C9A84C]/15 to-transparent" />
    </div>
  )
}

function StatBox({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl p-2.5 text-center transition-all duration-200 ${highlight ? 'glass-card-gold' : 'glass-card'}`}>
      <p className={`text-sm font-bold tabular-nums ${highlight ? 'text-[#E8D48B]' : 'text-[#C9A84C]'}`}>
        {value}
      </p>
      <p className="text-[9px] font-medium text-white/30 tracking-wider uppercase mt-0.5">{label}</p>
    </div>
  )
}

function RosterSkeleton() {
  return (
    <div className="space-y-5 pb-2 animate-in fade-in duration-300">
      {/* Header skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Skeleton className="w-8 h-8 rounded-lg bg-white/[0.04]" />
          <div>
            <Skeleton className="h-5 w-20 bg-white/[0.04]" />
            <Skeleton className="h-3 w-28 mt-1 bg-white/[0.04]" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-7 w-12 rounded-full bg-white/[0.04]" />
          <Skeleton className="h-7 w-16 rounded-full bg-white/[0.04]" />
        </div>
      </div>

      {/* Search skeleton */}
      <Skeleton className="h-10 w-full rounded-xl bg-white/[0.04]" />

      {/* Player card skeletons */}
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="glass-card rounded-xl border-l-2 border-l-[#C9A84C]/10">
          <div className="p-3 flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-full bg-white/[0.04]" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-28 bg-white/[0.04]" />
              <Skeleton className="h-3 w-20 bg-white/[0.04]" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-12 bg-white/[0.04]" />
              <Skeleton className="h-3 w-10 bg-white/[0.04]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
