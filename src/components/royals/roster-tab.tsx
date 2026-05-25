'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchTeamDetail, type PlayerData } from '@/lib/api'
import { ROYALS_TEAM_ID, ROYALS_COLOR, ROYALS_LOGO } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Users, Crown, Swords, CircleDot } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'

const POSITION_GROUPS = {
  pitchers: ['P'],
  catchers: ['C'],
  infield: ['1B', '2B', '3B', 'SS'],
  outfield: ['LF', 'CF', 'RF'],
  dh: ['DH'],
}

const POSITION_LABELS: Record<string, string> = {
  P: 'Lanzador',
  C: 'Receptor',
  '1B': '1B', '2B': '2B', '3B': '3B', SS: 'SS',
  LF: 'LF', CF: 'CF', RF: 'RF',
  DH: 'Bateador DH',
  DT: 'Director Técnico',
}

// Check if a multi-position string contains a specific position
function hasPosition(posString: string, positions: string[]): boolean {
  const playerPositions = posString.split(',').map(p => p.trim())
  return playerPositions.some(p => positions.includes(p))
}

// Get the primary (first) position from a multi-position string
function getPrimaryPosition(posString: string): string {
  return posString.split(',')[0].trim()
}

// Check if player is primarily a pitcher
function isPitcher(posString: string): boolean {
  const positions = posString.split(',').map(p => p.trim())
  return positions.includes('P')
}

// Get display label for multi-position
function getPositionLabel(posString: string): string {
  const positions = posString.split(',').map(p => p.trim())
  return positions.map(p => POSITION_LABELS[p] || p).join(' / ')
}

// Categorize player into a primary group based on their positions
function getPrimaryGroup(posString: string): string {
  const positions = posString.split(',').map(p => p.trim())
  // Priority: P > C > DH > IF > OF > DT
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
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar roster</div>
  if (!team) return null

  const players = team.players as PlayerData[]
  const filtered = search
    ? players.filter(p =>
        `${p.firstName} ${p.lastName} ${p.nickname || ''}`.toLowerCase().includes(search.toLowerCase())
      )
    : players

  // Group by primary position using multi-position aware logic
  const pitchers = filtered.filter(p => getPrimaryGroup(p.position) === 'pitchers')
  const catchers = filtered.filter(p => getPrimaryGroup(p.position) === 'catchers')
  const infielders = filtered.filter(p => getPrimaryGroup(p.position) === 'infield')
  const outfielders = filtered.filter(p => getPrimaryGroup(p.position) === 'outfield')
  const dh = filtered.filter(p => getPrimaryGroup(p.position) === 'dh')
  const staff = filtered.filter(p => getPrimaryGroup(p.position) === 'staff')

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
          <h3 className="text-sm font-bold">Roster ({players.length} jugadores)</h3>
        </div>
        <Badge className="text-[10px] font-semibold" style={{ backgroundColor: ROYALS_COLOR, color: 'white' }}>
          {team.stats.won}G - {team.stats.lost}P
        </Badge>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Buscar jugador..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-transparent"
        />
      </div>

      {/* Position Groups */}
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

      {filtered.length === 0 && (
        <div className="text-center py-8 text-muted-foreground text-sm">
          No se encontraron jugadores
        </div>
      )}

      {/* Player Detail Dialog */}
      <Dialog open={!!selectedPlayer} onOpenChange={(open) => !open && setSelectedPlayer(null)}>
        <DialogContent className="max-w-sm">
          {selectedPlayer && <PlayerDetail player={selectedPlayer} />}
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}

function PositionGroup({ title, icon, players, onSelect }: { title: string; icon: string; players: PlayerData[]; onSelect: (p: PlayerData) => void }) {
  return (
    <div>
      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2 px-1 flex items-center gap-1.5">
        <span>{icon}</span> {title} ({players.length})
      </h4>
      <div className="space-y-1.5">
        {players.map((player, index) => (
          <motion.div
            key={player.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.03 }}
          >
            <Card
              className="rounded-xl shadow-sm border-0 cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => onSelect(player)}
            >
              <CardContent className="p-3 flex items-center gap-3">
                {/* Photo */}
                {player.photo ? (
                  <Image
                    src={player.photo}
                    alt={`${player.firstName} ${player.lastName}`}
                    width={40}
                    height={40}
                    className="w-10 h-10 rounded-full object-cover ring-2 ring-slate-100"
                  />
                ) : (
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold ring-2 ring-slate-100"
                    style={{ backgroundColor: ROYALS_COLOR }}
                  >
                    {player.number || player.firstName.charAt(0)}
                  </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    {player.number && (
                      <span className="text-xs font-bold" style={{ color: ROYALS_COLOR }}>#{player.number}</span>
                    )}
                    <p className="text-sm font-semibold truncate">
                      {player.firstName} {player.lastName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-muted-foreground">{getPositionLabel(player.position)}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {player.batHand === 'L' ? '🧑‍🦱 Z' : player.batHand === 'S' ? '🔄 A' : '👉 D'} • {player.throwHand === 'L' ? '🤚 Z' : '👉 D'}
                    </span>
                  </div>
                </div>

                {/* Quick stats */}
                <div className="text-right">
                  {isPitcher(player.position) ? (
                    player.hasStats ? (
                      <>
                        <p className="text-xs font-bold" style={{ color: ROYALS_COLOR }}>{player.era.toFixed(2)} ERA</p>
                        <p className="text-[10px] text-muted-foreground">{player.pitcherStrikeouts} K</p>
                      </>
                    ) : null
                  ) : (
                    player.hasStats ? (
                      <>
                        <p className="text-xs font-bold" style={{ color: ROYALS_COLOR }}>{player.avg.toFixed(3).replace(/^0/, '')} AVG</p>
                        <p className="text-[10px] text-muted-foreground">{player.homeRuns} HR • {player.rbi} RBI</p>
                      </>
                    ) : null
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

function PlayerDetail({ player }: { player: PlayerData }) {
  const playerIsPitcher = isPitcher(player.position)
  
  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-3">
          {player.photo ? (
            <Image src={player.photo} alt={player.firstName} width={48} height={48} className="w-12 h-12 rounded-full object-cover" />
          ) : (
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-bold" style={{ backgroundColor: ROYALS_COLOR }}>
              {player.number || player.firstName.charAt(0)}
            </div>
          )}
          <div>
            <p className="text-base font-bold">
              {player.firstName} {player.lastName}
              {player.nickname && <span className="text-muted-foreground font-normal text-sm ml-1.5">&ldquo;{player.nickname}&rdquo;</span>}
            </p>
            <p className="text-xs text-muted-foreground">
              #{player.number} • {getPositionLabel(player.position)}
              {player.batHand === 'L' ? ' • Batea Z' : player.batHand === 'S' ? ' • Batea A' : ' • Batea D'}
              {player.throwHand === 'L' ? ' • Lanza Z' : ' • Lanza D'}
            </p>
          </div>
        </DialogTitle>
      </DialogHeader>

      {playerIsPitcher ? (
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
          <StatBox label="AVG" value={player.avg > 0 ? player.avg.toFixed(3).replace(/^0/, '') : '-'} />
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
          <StatBox label="OPS" value={player.ops > 0 ? player.ops.toFixed(3).replace(/^0/, '') : '-'} />
        </div>
      )}

      {!player.hasStats && (
        <p className="text-xs text-center text-muted-foreground py-2">
          Sin estadísticas registradas aún
        </p>
      )}
    </div>
  )
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2 bg-slate-50 rounded-xl text-center">
      <p className="text-sm font-bold" style={{ color: ROYALS_COLOR }}>{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  )
}

function RosterSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <Skeleton className="h-9 w-full rounded-xl" />
      {Array.from({ length: 5 }).map((_, i) => (
        <Card key={i} className="rounded-xl shadow-sm border-0">
          <CardContent className="p-3 flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-28 mb-1" />
              <Skeleton className="h-3 w-20" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
