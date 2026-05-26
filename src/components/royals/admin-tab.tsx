'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchMatches, fetchMatchEvents, saveMatchEvents, fetchTeamDetail, type MatchData, BATTER_EVENT_TYPES, PITCHER_EVENT_TYPES } from '@/lib/api'
import { ROYALS_TEAM_ID } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useAuth } from '@/lib/auth-context'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Shield, Lock, LogOut, Save, Trash2, Plus, Minus, ChevronDown, ChevronUp,
  CheckCircle, AlertCircle, Loader2, Users
} from 'lucide-react'
import { toast } from 'sonner'

function isPitcher(posString: string): boolean {
  return posString.split(',').map(p => p.trim()).includes('P')
}

export default function AdminTab() {
  const { isAdmin, logout } = useAuth()

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4">
        <div className="w-16 h-16 rounded-2xl bg-[#C41E3A]/10 flex items-center justify-center mb-4">
          <Lock className="h-8 w-8 text-[#C41E3A]/40" />
        </div>
        <p className="text-sm text-slate-400 text-center">
          Acceso restringido a administradores
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-2 animate-slide-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#C41E3A]/10 flex items-center justify-center">
            <Shield className="h-4 w-4 text-[#C41E3A]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gradient-gold tracking-tight">Admin</h3>
            <p className="text-[10px] text-slate-400 -mt-0.5 font-medium tracking-wider uppercase">Gestión de Estadísticas</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-xs font-bold hover:bg-red-100 transition-colors"
        >
          <LogOut className="h-3 w-3" />
          Salir
        </button>
      </div>

      {/* Admin badge */}
      <div className="glass-card-gold rounded-2xl p-4 flex items-center gap-3 gold-glow">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #C41E3A, #8B0000)' }}>
          <Shield className="h-5 w-5 text-white" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-slate-800">Modo Administrador</p>
          <p className="text-[10px] text-slate-400">Puedes editar estadísticas de partidos</p>
        </div>
        <Badge className="bg-[#C41E3A] text-white text-[9px] font-bold">ADMIN</Badge>
      </div>

      {/* Game selector */}
      <GameStatsEditor />
    </div>
  )
}

/* ═══════════════════════════════════════════════════════
   GAME STATS EDITOR - Select a game and edit stats
   ═══════════════════════════════════════════════════════ */

function GameStatsEditor() {
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null)
  const [showGameList, setShowGameList] = useState(true)

  const { data: matches, isLoading: matchesLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: () => fetchMatches(),
  })

  // Filter to Royals games only
  const royalsGames = (matches || []).filter(
    (m: MatchData) => m.homeTeam.id === ROYALS_TEAM_ID || m.awayTeam.id === ROYALS_TEAM_ID
  )

  const finishedGames = royalsGames.filter(m => m.status === 'FINISHED').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  const scheduledGames = royalsGames.filter(m => m.status === 'SCHEDULED').sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

  if (matchesLoading) return <GamesSkeleton />

  return (
    <div className="space-y-4">
      {/* Game selector header */}
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold uppercase tracking-[0.15em] text-[#C41E3A]">Seleccionar Partido</h4>
        <button
          onClick={() => setShowGameList(!showGameList)}
          className="flex items-center gap-1 text-[10px] text-[#C41E3A]/60 font-bold"
        >
          {showGameList ? 'Ocultar' : 'Mostrar'} {showGameList ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      {showGameList && (
        <div className="space-y-2 stagger-children">
          {/* Finished games */}
          {finishedGames.length > 0 && (
            <>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">Finalizados</p>
              {finishedGames.map(game => (
                <GameCard
                  key={game.id}
                  game={game}
                  isSelected={selectedGameId === game.id}
                  onSelect={() => setSelectedGameId(game.id)}
                />
              ))}
            </>
          )}

          {/* Scheduled games */}
          {scheduledGames.length > 0 && (
            <>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1 pt-2">Programados</p>
              {scheduledGames.map(game => (
                <GameCard
                  key={game.id}
                  game={game}
                  isSelected={selectedGameId === game.id}
                  onSelect={() => setSelectedGameId(game.id)}
                />
              ))}
            </>
          )}

          {royalsGames.length === 0 && (
            <div className="glass-card rounded-2xl py-8 text-center">
              <p className="text-xs text-slate-400">No hay partidos disponibles</p>
            </div>
          )}
        </div>
      )}

      {/* Stats editor for selected game */}
      {selectedGameId && (
        <MatchEventsEditor gameId={selectedGameId} />
      )}
    </div>
  )
}

function GameCard({ game, isSelected, onSelect }: { game: MatchData; isSelected: boolean; onSelect: () => void }) {
  const isFinished = game.status === 'FINISHED'

  return (
    <button
      onClick={onSelect}
      className={`w-full text-left glass-card rounded-xl p-3 transition-all duration-200 hover:gold-glow ${
        isSelected ? 'ring-2 ring-[#C41E3A]/40 gold-glow' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
              isFinished ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'
            }`}>
              {isFinished ? 'FIN' : 'PROG'}
            </span>
            <span className="text-[10px] text-slate-400">
              {format(new Date(game.date), "d MMM", { locale: es })}
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-800 mt-1 truncate">
            {game.homeTeam.nickname || game.homeTeam.name} vs {game.awayTeam.nickname || game.awayTeam.name}
          </p>
          {isFinished && (
            <p className="text-xs text-[#C41E3A] font-bold mt-0.5">
              {game.homeScore} - {game.awayScore}
            </p>
          )}
        </div>
        {isSelected && (
          <CheckCircle className="h-5 w-5 text-[#C41E3A] shrink-0" />
        )}
      </div>
    </button>
  )
}

/* ═══════════════════════════════════════════════════════
   MATCH EVENTS EDITOR - Edit player stats for a game
   ═══════════════════════════════════════════════════════ */

function MatchEventsEditor({ gameId }: { gameId: string }) {
  const queryClient = useQueryClient()
  const [playerEvents, setPlayerEvents] = useState<Map<string, Map<string, number>>>(new Map())
  const [showAddPlayer, setShowAddPlayer] = useState(false)
  const [initializedGameId, setInitializedGameId] = useState<string | null>(null)

  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['match-events', gameId],
    queryFn: () => fetchMatchEvents(gameId),
    enabled: !!gameId,
  })

  const { data: team } = useQuery({
    queryKey: ['team', ROYALS_TEAM_ID],
    queryFn: () => fetchTeamDetail(ROYALS_TEAM_ID),
  })

  // Build initial map from server data - used as initial state computation
  const serverPlayerEvents = (() => {
    if (!eventsData) return new Map<string, Map<string, number>>()
    const newMap = new Map<string, Map<string, number>>()
    for (const player of eventsData.players) {
      const statMap = new Map<string, number>()
      for (const [key, value] of Object.entries(player.stats)) {
        statMap.set(key, value)
      }
      newMap.set(player.playerId, statMap)
    }
    return newMap
  })()

  // Initialize or reset when game changes
  if (gameId !== initializedGameId) {
    setInitializedGameId(gameId)
    setPlayerEvents(new Map(serverPlayerEvents))
  }

  const saveMutation = useMutation({
    mutationFn: (finalize: boolean) => {
      const events: { player_id: string; event_type: string; value: number }[] = []
      for (const [playerId, stats] of playerEvents) {
        for (const [eventType, value] of stats) {
          if (value > 0) {
            events.push({ player_id: playerId, event_type: eventType, value })
          }
        }
      }
      return saveMatchEvents({ game_id: gameId, events, finalize })
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Estadísticas guardadas')
      queryClient.invalidateQueries({ queryKey: ['match-events', gameId] })
      queryClient.invalidateQueries({ queryKey: ['team'] })
      queryClient.invalidateQueries({ queryKey: ['matches'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      queryClient.invalidateQueries({ queryKey: ['league'] })
    },
    onError: (error: any) => {
      toast.error(error.message || 'Error al guardar')
    },
  })

  const updateStat = (playerId: string, eventType: string, value: number) => {
    const newMap = new Map(playerEvents)
    const playerMap = new Map(newMap.get(playerId) || new Map())
    if (value <= 0) {
      playerMap.delete(eventType)
    } else {
      playerMap.set(eventType, value)
    }
    if (playerMap.size === 0) {
      newMap.delete(playerId)
    } else {
      newMap.set(playerId, playerMap)
    }
    setPlayerEvents(newMap)
  }

  const incrementStat = (playerId: string, eventType: string) => {
    const current = playerEvents.get(playerId)?.get(eventType) || 0
    updateStat(playerId, eventType, current + 1)
  }

  const decrementStat = (playerId: string, eventType: string) => {
    const current = playerEvents.get(playerId)?.get(eventType) || 0
    if (current > 0) {
      updateStat(playerId, eventType, current - 1)
    }
  }

  const addPlayer = (playerId: string) => {
    if (!playerEvents.has(playerId)) {
      const newMap = new Map(playerEvents)
      newMap.set(playerId, new Map())
      setPlayerEvents(newMap)
    }
    setShowAddPlayer(false)
  }

  const removePlayer = (playerId: string) => {
    const newMap = new Map(playerEvents)
    newMap.delete(playerId)
    setPlayerEvents(newMap)
  }

  // Build player info map from events data or team data
  const playerInfoMap = new Map<string, { firstName: string; lastName: string; number: number; position: string }>()

  if (eventsData?.players) {
    for (const p of eventsData.players) {
      playerInfoMap.set(p.playerId, {
        firstName: p.firstName,
        lastName: p.lastName,
        number: p.number,
        position: p.position,
      })
    }
  }

  if (team?.players) {
    for (const p of team.players) {
      if (!playerInfoMap.has(p.id)) {
        playerInfoMap.set(p.id, {
          firstName: p.firstName,
          lastName: p.lastName,
          number: p.number || 0,
          position: p.position,
        })
      }
    }
  }

  // Players already in the editor
  const activePlayerIds = Array.from(playerEvents.keys())
  // Players available to add
  const availablePlayers = (team?.players || []).filter(p => !activePlayerIds.includes(p.id))

  if (eventsLoading && initializedGameId !== gameId) {
    return (
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <Skeleton className="h-5 w-32 bg-slate-200" />
        <Skeleton className="h-40 w-full bg-slate-200" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Editor header */}
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold uppercase tracking-[0.15em] text-[#C41E3A]">Editar Estadísticas</h4>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => saveMutation.mutate(false)}
            disabled={saveMutation.isPending}
            className="h-7 text-[10px] font-bold border-[#C41E3A]/20 text-[#C41E3A] hover:bg-[#C41E3A]/5"
          >
            {saveMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Save className="h-3 w-3 mr-1" />}
            Guardar
          </Button>
          <Button
            size="sm"
            onClick={() => saveMutation.mutate(true)}
            disabled={saveMutation.isPending}
            className="h-7 text-[10px] font-bold bg-[#C41E3A] hover:bg-[#8B0000] text-white"
          >
            {saveMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <CheckCircle className="h-3 w-3 mr-1" />}
            Finalizar
          </Button>
        </div>
      </div>

      {/* Player stats cards */}
      <div className="space-y-3 stagger-children">
        {activePlayerIds.map(playerId => {
          const info = playerInfoMap.get(playerId)
          const stats = playerEvents.get(playerId) || new Map()
          const isP = isPitcher(info?.position || '')
          const eventTypes = isP ? PITCHER_EVENT_TYPES : BATTER_EVENT_TYPES

          return (
            <div key={playerId} className="glass-card rounded-2xl overflow-hidden">
              {/* Player header */}
              <div className="flex items-center justify-between p-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#C41E3A]/10 flex items-center justify-center text-[10px] font-black text-[#C41E3A]">
                    {info?.number || '#'}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{info?.firstName} {info?.lastName}</p>
                    <p className="text-[9px] text-slate-400 uppercase tracking-wider">{isP ? 'Lanzador' : 'Bateador'}</p>
                  </div>
                </div>
                <button
                  onClick={() => removePlayer(playerId)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-red-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Stats grid */}
              <div className="p-3 grid grid-cols-4 gap-1.5">
                {eventTypes.map(et => {
                  const value = stats.get(et.key) || 0
                  return (
                    <div key={et.key} className="flex flex-col items-center p-1.5 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{et.label}</span>
                      <span className="text-base font-black text-slate-800 tabular-nums my-0.5">{value}</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => decrementStat(playerId, et.key)}
                          className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-red-500 hover:border-red-200 transition-colors"
                        >
                          <Minus className="h-2.5 w-2.5" />
                        </button>
                        <button
                          onClick={() => incrementStat(playerId, et.key)}
                          className="w-5 h-5 rounded-md bg-[#C41E3A]/10 border border-[#C41E3A]/20 flex items-center justify-center text-[#C41E3A] hover:bg-[#C41E3A]/20 transition-colors"
                        >
                          <Plus className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Direct value input for IP (pitchers) */}
              {isP && (
                <div className="px-3 pb-3">
                  <div className="flex items-center gap-2">
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">IP (tercios):</label>
                    <Input
                      type="number"
                      min="0"
                      value={stats.get('IP') || 0}
                      onChange={(e) => updateStat(playerId, 'IP', parseInt(e.target.value) || 0)}
                      className="h-7 w-20 text-xs text-center font-bold"
                    />
                    <span className="text-[9px] text-slate-400">Ej: 5.1 IP = 16 tercios</span>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Add player button */}
      {availablePlayers.length > 0 && (
        <div className="relative">
          <Button
            variant="outline"
            onClick={() => setShowAddPlayer(!showAddPlayer)}
            className="w-full h-10 text-xs font-bold border-dashed border-[#C41E3A]/30 text-[#C41E3A] hover:bg-[#C41E3A]/5"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Agregar Jugador
          </Button>

          {showAddPlayer && (
            <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-white rounded-xl border border-slate-200 shadow-lg max-h-60 overflow-y-auto custom-scrollbar">
              {availablePlayers.map(player => (
                <button
                  key={player.id}
                  onClick={() => addPlayer(player.id)}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-2.5 border-b border-slate-100 last:border-0 transition-colors"
                >
                  <span className="w-6 h-6 rounded-md bg-[#C41E3A]/10 flex items-center justify-center text-[9px] font-bold text-[#C41E3A] shrink-0">
                    {player.number || '#'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800 truncate">{player.firstName} {player.lastName}</p>
                    <p className="text-[9px] text-slate-400">{player.position}</p>
                  </div>
                  <Plus className="h-3.5 w-3.5 text-[#C41E3A]/40" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {activePlayerIds.length === 0 && (
        <div className="glass-card rounded-2xl py-8 text-center">
          <Users className="h-8 w-8 text-[#C41E3A]/20 mx-auto mb-3" />
          <p className="text-sm text-slate-400 font-medium">Sin jugadores en este partido</p>
          <p className="text-xs text-slate-400 mt-1">Agrega jugadores para registrar estadísticas</p>
        </div>
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════
   SKELETONS
   ═══════════════════════════════════════════════════════ */

function GamesSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="glass-card rounded-xl p-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-16 bg-slate-200" />
              <Skeleton className="h-4 w-32 bg-slate-200" />
            </div>
            <Skeleton className="h-4 w-10 bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  )
}
