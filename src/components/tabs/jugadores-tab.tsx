'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchPlayers, fetchPlayerDetail, type PlayerData } from '@/lib/api'
import { useAppStore } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Search, ArrowLeft, Flame, Target, Zap, Shield } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const POSITION_FILTERS = [
  { key: 'Todos', label: 'Todos' },
  { key: 'P', label: 'Lanzador' },
  { key: 'C', label: 'Receptor' },
  { key: '1B', label: '1B' },
  { key: '2B', label: '2B' },
  { key: '3B', label: '3B' },
  { key: 'SS', label: 'SS' },
  { key: 'LF', label: 'LF' },
  { key: 'CF', label: 'CF' },
  { key: 'RF', label: 'RF' },
  { key: 'DH', label: 'DH' },
]

const POSITION_LABELS: Record<string, string> = {
  P: 'Lanzador',
  C: 'Receptor',
  '1B': '1B',
  '2B': '2B',
  '3B': '3B',
  SS: 'Campocorto',
  LF: 'Jardinero Izq.',
  CF: 'Jardinero Central',
  RF: 'Jardinero Der.',
  DH: 'Bateador Designado',
}

const BATS_LABELS: Record<string, string> = {
  R: 'Derecha',
  L: 'Zurda',
  S: 'Switch',
}

const THROWS_LABELS: Record<string, string> = {
  R: 'Derecha',
  L: 'Zurda',
}

const EVENT_ICONS: Record<string, string> = {
  HOME_RUN: '⚾',
  DOUBLE: '⚾',
  TRIPLE: '⚾',
  HIT: '⚾',
  RBI: '🎯',
  STOLEN_BASE: '💨',
  STRIKEOUT: '🔥',
  WALK: '🚶',
  HIT_BY_PITCH: '🤕',
  SAC_FLY: '🪰',
  COMPLETE_GAME: '⭐',
  SHUTOUT: '⭐',
  SAVE: '🛡️',
  ERROR: '❌',
}

const EVENT_LABELS: Record<string, string> = {
  HOME_RUN: 'HR',
  DOUBLE: '2B',
  TRIPLE: '3B',
  HIT: 'H',
  RBI: 'RBI',
  STOLEN_BASE: 'SB',
  STRIKEOUT: 'K',
  WALK: 'BB',
  HIT_BY_PITCH: 'HBP',
  SAC_FLY: 'SF',
  COMPLETE_GAME: 'CG',
  SHUTOUT: 'SHO',
  SAVE: 'SV',
  ERROR: 'E',
}

function inningLabel(inning: number): string {
  const suffix = inning === 1 ? 'er' : 'a'
  return `${inning}ª`
}

export default function JugadoresTab() {
  const { selectedPlayerId, setSelectedPlayerId } = useAppStore()
  const [search, setSearch] = useState('')
  const [positionFilter, setPositionFilter] = useState('Todos')

  const { data: players, isLoading, error } = useQuery({
    queryKey: ['players', search, positionFilter],
    queryFn: () => fetchPlayers(search || undefined, positionFilter !== 'Todos' ? positionFilter : undefined),
  })

  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar jugadores</div>

  // If a player is selected, show detail
  if (selectedPlayerId) {
    return <PlayerProfilePanel playerId={selectedPlayerId} onBack={() => setSelectedPlayerId(null)} />
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-3 pb-2"
    >
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar jugador..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 rounded-xl bg-white border-0 shadow-sm"
        />
      </div>

      {/* Position filters */}
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 pb-1">
          {POSITION_FILTERS.map(filter => (
            <button
              key={filter.key}
              onClick={() => setPositionFilter(filter.key)}
              className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium transition-all shrink-0 ${
                positionFilter === filter.key
                  ? 'bg-green-500 text-white shadow-sm'
                  : 'bg-white text-muted-foreground hover:bg-gray-50 border'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </ScrollArea>

      {/* Player list */}
      {isLoading ? (
        <JugadoresSkeleton />
      ) : !players || players.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-sm">
          No se encontraron jugadores
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {players.map((player, index) => (
              <PlayerCard key={player.id} player={player} index={index} onClick={() => setSelectedPlayerId(player.id)} />
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  )
}

function PlayerCard({ player, index, onClick }: { player: PlayerData; index: number; onClick: () => void }) {
  const initials = `${player.firstName.charAt(0)}${player.lastName.charAt(0)}`

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      transition={{ delay: Math.min(index * 0.02, 0.3) }}
      whileTap={{ scale: 0.98 }}
    >
      <Card
        className="rounded-2xl shadow-sm border-0 cursor-pointer hover:shadow-md transition-shadow"
        onClick={onClick}
      >
        <CardContent className="p-3">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
              style={{ backgroundColor: player.teamColor }}
            >
              {initials}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold truncate">{player.firstName} {player.lastName}</p>
                <span className="text-xs text-muted-foreground font-mono">#{player.number}</span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {POSITION_LABELS[player.position] || player.position}
                </Badge>
                <div className="flex items-center gap-1">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: player.teamColor }}
                  />
                  <span className="text-xs text-muted-foreground truncate">{player.teamName}</span>
                </div>
              </div>
            </div>

            {/* Stats */}
            {player.isPitcher ? (
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-center">
                  <p className="text-sm font-bold">{player.era.toFixed(2)}</p>
                  <p className="text-[10px] text-muted-foreground">ERA</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold">{player.pitcherStrikeouts}</p>
                  <p className="text-[10px] text-muted-foreground">K</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-center">
                  <p className="text-sm font-bold">{player.avg.toFixed(3).replace(/^0/, '')}</p>
                  <p className="text-[10px] text-muted-foreground">AVG</p>
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold">{player.homeRuns}</p>
                  <p className="text-[10px] text-muted-foreground">HR</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function PlayerProfilePanel({ playerId, onBack }: { playerId: string; onBack: () => void }) {
  const { data: player, isLoading } = useQuery({
    queryKey: ['player', playerId],
    queryFn: () => fetchPlayerDetail(playerId),
  })

  if (isLoading) return <PlayerDetailSkeleton />
  if (!player) return <div className="p-4 text-center text-muted-foreground">Jugador no encontrado</div>

  const initials = `${player.firstName.charAt(0)}${player.lastName.charAt(0)}`
  const age = player.birthDate
    ? Math.floor((Date.now() - new Date(player.birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
    : null

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.25 }}
      className="space-y-4 pb-2"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl"
          style={{ backgroundColor: player.teamColor }}
        >
          {initials}
        </div>
        <div>
          <h2 className="text-lg font-bold">{player.firstName} {player.lastName}</h2>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>#{player.number}</span>
            <span>•</span>
            <span>{POSITION_LABELS[player.position] || player.position}</span>
            <span>•</span>
            <span>Batea: {BATS_LABELS[player.bats] || player.bats}</span>
            <span>•</span>
            <span>Lanza: {THROWS_LABELS[player.throws] || player.throws}</span>
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: player.teamColor }}
            />
            <span className="text-xs text-muted-foreground">{player.teamName}</span>
          </div>
        </div>
      </div>

      {/* Personal info */}
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <div className="flex gap-4 text-sm flex-wrap">
            {player.nationality && (
              <div>
                <p className="text-xs text-muted-foreground">Nacionalidad</p>
                <p className="font-medium">{player.nationality}</p>
              </div>
            )}
            {age !== null && (
              <div>
                <p className="text-xs text-muted-foreground">Edad</p>
                <p className="font-medium">{age} años</p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Batea</p>
              <p className="font-medium">{BATS_LABELS[player.bats] || player.bats}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Lanza</p>
              <p className="font-medium">{THROWS_LABELS[player.throws] || player.throws}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Batter Stats */}
      {!player.isPitcher && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5">
              <Target className="h-4 w-4 text-green-500" />
              Estadísticas de Bateo
            </h3>
            <div className="grid grid-cols-4 gap-2">
              <StatBox label="AVG" value={player.avg.toFixed(3).replace(/^0/, '')} color="text-green-600" />
              <StatBox label="HR" value={player.homeRuns} icon={<Flame className="h-3.5 w-3.5" />} color="text-green-600" />
              <StatBox label="RBI" value={player.rbi} icon={<Target className="h-3.5 w-3.5" />} color="text-green-600" />
              <StatBox label="H" value={player.hits} />
              <StatBox label="2B" value={player.doubles} />
              <StatBox label="3B" value={player.triples} />
              <StatBox label="BB" value={player.walks} />
              <StatBox label="SO" value={player.strikeouts} color="text-red-500" />
              <StatBox label="SB" value={player.stolenBases} icon={<Zap className="h-3.5 w-3.5" />} />
              <StatBox label="SLG" value={player.slg.toFixed(3).replace(/^0/, '')} />
              <StatBox label="OBP" value={player.obp.toFixed(3).replace(/^0/, '')} />
              <StatBox label="OPS" value={player.ops.toFixed(3).replace(/^0/, '')} color="text-green-600" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Pitcher Stats */}
      {player.isPitcher && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-green-500" />
              Estadísticas de Pitcheo
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <StatBox label="ERA" value={player.era.toFixed(2)} color="text-green-600" />
              <StatBox label="K" value={player.pitcherStrikeouts} icon={<Flame className="h-3.5 w-3.5" />} color="text-green-600" />
              <StatBox label="SV" value={player.saves} icon={<Shield className="h-3.5 w-3.5" />} />
              <StatBox label="J" value={player.inningsPitched} />
              <StatBox label="IP" value={player.inningsPitched} />
              <StatBox label="CG" value={player.completeGames} />
              <StatBox label="SHO" value={player.shutouts} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Matches */}
      {player.recentMatches.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold mb-3">Partidos Recientes</h3>
            <div className="space-y-2">
              {player.recentMatches.slice(0, 5).map((match, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: match.opponentColor }}
                    />
                    <span className="text-sm">
                      {match.isHome ? 'vs' : '@'} {match.opponent}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {match.events.map((event, j) => (
                      <Badge
                        key={j}
                        variant="secondary"
                        className={`text-[10px] px-1.5 ${
                          event.eventType === 'HOME_RUN' ? 'bg-green-100 text-green-700' :
                          event.eventType === 'STRIKEOUT' ? 'bg-red-100 text-red-700' :
                          event.eventType === 'RBI' ? 'bg-amber-100 text-amber-700' :
                          event.eventType === 'STOLEN_BASE' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {EVENT_ICONS[event.eventType]} {EVENT_LABELS[event.eventType]} ({inningLabel(event.inning)})
                      </Badge>
                    ))}
                    {match.events.length === 0 && (
                      <span className="text-xs text-muted-foreground">Sin eventos</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </motion.div>
  )
}

function StatBox({ icon, label, value, color }: { icon?: React.ReactNode; label: string; value: string | number; color?: string }) {
  return (
    <div className="text-center p-2 rounded-xl bg-gray-50">
      <div className={`mx-auto mb-0.5 flex justify-center ${color || 'text-muted-foreground'}`}>{icon}</div>
      <p className={`text-sm font-bold ${color || ''}`}>{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  )
}

function JugadoresSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              <Skeleton className="w-11 h-11 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-4 w-28 mb-1" />
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="flex gap-3">
                <Skeleton className="h-6 w-8" />
                <Skeleton className="h-6 w-8" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function PlayerDetailSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton className="w-8 h-8 rounded-full" />
        <Skeleton className="w-14 h-14 rounded-full" />
        <div>
          <Skeleton className="h-5 w-32 mb-1" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="text-center">
                <Skeleton className="h-6 w-8 mx-auto mb-1" />
                <Skeleton className="h-3 w-10 mx-auto" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
