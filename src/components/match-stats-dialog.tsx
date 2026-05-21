'use client'

import { useState, useCallback, useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchMatchEvents,
  saveMatchEvents,
  BATTER_EVENT_TYPES,
  PITCHER_EVENT_TYPES,
  type MatchData,
} from '@/lib/api'
import { supabaseBrowser } from '@/lib/supabase'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CheckCircle2, Loader2, Minus, Plus, Save, Trash2, FileText, ChevronDown, ChevronUp, Calculator } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useToast } from '@/hooks/use-toast'
import Image from 'next/image'

interface MatchStatsDialogProps {
  match: MatchData
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface PlayerStatRow {
  playerId: string
  firstName: string
  lastName: string
  nickname: string | null
  number: number
  position: string
  isPitcher: boolean
  stats: Record<string, number>
}

export default function MatchStatsDialog({ match, open, onOpenChange }: MatchStatsDialogProps) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [homePlayers, setHomePlayers] = useState<PlayerStatRow[]>([])
  const [awayPlayers, setAwayPlayers] = useState<PlayerStatRow[]>([])
  const [activeTeam, setActiveTeam] = useState<'home' | 'away'>('home')
  const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null)
  const [hasChanges, setHasChanges] = useState(false)
  const [finalize, setFinalize] = useState(false)

  // Fetch existing match events
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['match-events', match.id],
    queryFn: () => fetchMatchEvents(match.id),
    enabled: open,
  })

  // Fetch rosters for both teams
  const { data: homeRoster } = useQuery({
    queryKey: ['team-players', match.homeTeam.id],
    queryFn: async () => {
      const { data } = await supabaseBrowser
        .from('players')
        .select('id, first_name, last_name, nickname, number, position')
        .eq('team_id', match.homeTeam.id)
        .order('position')
        .order('last_name')
      return data || []
    },
    enabled: open,
  })

  const { data: awayRoster } = useQuery({
    queryKey: ['team-players', match.awayTeam.id],
    queryFn: async () => {
      const { data } = await supabaseBrowser
        .from('players')
        .select('id, first_name, last_name, nickname, number, position')
        .eq('team_id', match.awayTeam.id)
        .order('position')
        .order('last_name')
      return data || []
    },
    enabled: open,
  })

  // Initialize player stats when data loads
  useEffect(() => {
    if (!homeRoster || !awayRoster) return

    const existingStats = new Map<string, Record<string, number>>()
    for (const p of eventsData?.players || []) {
      existingStats.set(p.playerId, p.stats)
    }

    const toStatRows = (roster: any[]): PlayerStatRow[] =>
      roster.map((p: any) => ({
        playerId: p.id,
        firstName: p.first_name,
        lastName: p.last_name,
        nickname: p.nickname,
        number: p.number || 0,
        position: p.position,
        isPitcher: p.position === 'P',
        stats: existingStats.get(p.id) ? { ...existingStats.get(p.id)! } : {},
      }))

    setHomePlayers(toStatRows(homeRoster))
    setAwayPlayers(toStatRows(awayRoster))
    setHasChanges(false)
  }, [homeRoster, awayRoster, eventsData])

  // Auto-calculate game result from player stats
  const calculatedResult = useMemo(() => {
    let homeScore = 0, awayScore = 0, homeHits = 0, awayHits = 0

    // Home team stats
    for (const p of homePlayers) {
      homeScore += p.stats['R'] || 0
      homeHits += p.stats['H'] || 0
    }

    // Away team stats
    for (const p of awayPlayers) {
      awayScore += p.stats['R'] || 0
      awayHits += p.stats['H'] || 0
    }

    return { homeScore, awayScore, homeHits, awayHits }
  }, [homePlayers, awayPlayers])

  const updatePlayerStat = useCallback((
    team: 'home' | 'away',
    playerId: string,
    eventType: string,
    delta: number
  ) => {
    const setter = team === 'home' ? setHomePlayers : setAwayPlayers
    setter(prev => prev.map(p => {
      if (p.playerId !== playerId) return p
      const current = p.stats[eventType] || 0
      const newVal = Math.max(0, current + delta)
      return {
        ...p,
        stats: {
          ...p.stats,
          [eventType]: newVal,
        },
      }
    }))
    setHasChanges(true)
  }, [])

  const handleSave = async () => {
    try {
      setSaving(true)

      const allPlayers = [...homePlayers, ...awayPlayers]
      const events: {
        player_id: string
        event_type: string
        inning?: number | null
        value: number
        description?: string | null
      }[] = []

      for (const player of allPlayers) {
        for (const [eventType, value] of Object.entries(player.stats)) {
          if (value > 0) {
            events.push({
              player_id: player.playerId,
              event_type: eventType,
              value,
              description: null,
            })
          }
        }
      }

      await saveMatchEvents({
        game_id: match.id,
        events,
        finalize,
      })

      queryClient.invalidateQueries({ queryKey: ['match-events', match.id] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      queryClient.invalidateQueries({ queryKey: ['players'] })
      queryClient.invalidateQueries({ queryKey: ['matches'] })
      queryClient.invalidateQueries({ queryKey: ['league'] })
      setHasChanges(false)

      toast({
        title: finalize ? 'Partido finalizado' : 'Estadísticas guardadas',
        description: `Resultado: ${calculatedResult.homeScore}-${calculatedResult.awayScore} | ${events.length} registros guardados`,
      })
    } catch (error: any) {
      toast({
        title: 'Error al guardar',
        description: error.message || 'No se pudieron guardar las estadísticas',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleClear = async () => {
    try {
      setSaving(true)
      setHomePlayers(prev => prev.map(p => ({ ...p, stats: {} })))
      setAwayPlayers(prev => prev.map(p => ({ ...p, stats: {} })))

      await saveMatchEvents({ game_id: match.id, events: [] })
      queryClient.invalidateQueries({ queryKey: ['match-events', match.id] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      queryClient.invalidateQueries({ queryKey: ['matches'] })
      queryClient.invalidateQueries({ queryKey: ['league'] })
      setHasChanges(false)

      toast({ title: 'Estadísticas eliminadas', description: 'Se eliminaron todas las estadísticas del partido' })
    } catch (error: any) {
      toast({
        title: 'Error al eliminar',
        description: error.message || 'No se pudieron eliminar las estadísticas',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const getPlayers = (team: 'home' | 'away') => team === 'home' ? homePlayers : awayPlayers

  const hasExistingStats = (eventsData?.totalEvents || 0) > 0
  const hasAnyPlayerStats = [...homePlayers, ...awayPlayers].some(p => Object.values(p.stats).some(v => v > 0))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[95vh] p-0 gap-0 overflow-hidden">
        {/* Header with auto-calculated scores */}
        <div className="bg-gradient-to-r from-green-500 to-green-600 p-4 text-white">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Registrar Estadísticas
            </DialogTitle>
          </DialogHeader>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {match.homeTeam.logo ? (
                <Image src={match.homeTeam.logo} alt={match.homeTeam.name} width={24} height={24} className="rounded-full" />
              ) : (
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ backgroundColor: match.homeTeam.color }}>
                  {match.homeTeam.nickname.charAt(0)}
                </div>
              )}
              <span className="font-bold text-lg">{calculatedResult.homeScore}</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-xs opacity-70">vs</span>
              {hasAnyPlayerStats && (
                <div className="flex items-center gap-1 mt-0.5">
                  <Calculator className="h-3 w-3" />
                  <span className="text-[9px] opacity-80">Auto R:{calculatedResult.homeHits}-{calculatedResult.awayHits} H</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg">{calculatedResult.awayScore}</span>
              {match.awayTeam.logo ? (
                <Image src={match.awayTeam.logo} alt={match.awayTeam.name} width={24} height={24} className="rounded-full" />
              ) : (
                <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ backgroundColor: match.awayTeam.color }}>
                  {match.awayTeam.nickname.charAt(0)}
                </div>
              )}
            </div>
          </div>
          {hasExistingStats && !hasChanges && (
            <div className="mt-2 flex items-center gap-1.5 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Estadísticas ya registradas ({eventsData?.totalEvents} eventos)</span>
            </div>
          )}
          {hasAnyPlayerStats && (
            <div className="mt-1 text-[10px] opacity-80">
              Carreras e Hits calculados de las estadísticas de los jugadores
            </div>
          )}
        </div>

        {/* Team Tabs */}
        <Tabs value={activeTeam} onValueChange={(v) => setActiveTeam(v as 'home' | 'away')} className="flex-1 flex flex-col">
          <TabsList className="w-full rounded-none border-b bg-white h-12">
            <TabsTrigger value="home" className="flex-1 gap-2 data-[state=active]:bg-green-50 data-[state=active]:text-green-700">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: match.homeTeam.color }} />
              {match.homeTeam.nickname}
            </TabsTrigger>
            <TabsTrigger value="away" className="flex-1 gap-2 data-[state=active]:bg-green-50 data-[state=active]:text-green-700">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: match.awayTeam.color }} />
              {match.awayTeam.nickname}
            </TabsTrigger>
          </TabsList>

          {/* Player list */}
          <div className="flex-1 overflow-hidden">
            <TabsContent value="home" className="m-0 h-full">
              <ScrollArea className="h-[48vh]">
                <div className="p-3 space-y-2">
                  {eventsLoading ? (
                    <LoadingSkeleton />
                  ) : (
                    <>
                      {/* Pitchers */}
                      {getPlayers('home').filter(p => p.isPitcher).length > 0 && (
                        <>
                          <div className="flex items-center gap-2 px-1 py-1">
                            <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">Lanzadores</Badge>
                          </div>
                          {getPlayers('home').filter(p => p.isPitcher).map(player => (
                            <PlayerStatCard
                              key={player.playerId}
                              player={player}
                              teamColor={match.homeTeam.color}
                              expanded={expandedPlayer === player.playerId}
                              onToggle={() => setExpandedPlayer(expandedPlayer === player.playerId ? null : player.playerId)}
                              onStatChange={(eventType, delta) => updatePlayerStat('home', player.playerId, eventType, delta)}
                            />
                          ))}
                        </>
                      )}
                      {/* Batters */}
                      {getPlayers('home').filter(p => !p.isPitcher).length > 0 && (
                        <>
                          <div className="flex items-center gap-2 px-1 py-1 mt-2">
                            <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">Bateadores</Badge>
                          </div>
                          {getPlayers('home').filter(p => !p.isPitcher).map(player => (
                            <PlayerStatCard
                              key={player.playerId}
                              player={player}
                              teamColor={match.homeTeam.color}
                              expanded={expandedPlayer === player.playerId}
                              onToggle={() => setExpandedPlayer(expandedPlayer === player.playerId ? null : player.playerId)}
                              onStatChange={(eventType, delta) => updatePlayerStat('home', player.playerId, eventType, delta)}
                            />
                          ))}
                        </>
                      )}
                      {getPlayers('home').length === 0 && (
                        <div className="text-center py-8 text-sm text-muted-foreground">
                          No hay jugadores en este equipo
                        </div>
                      )}
                    </>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="away" className="m-0 h-full">
              <ScrollArea className="h-[48vh]">
                <div className="p-3 space-y-2">
                  {eventsLoading ? (
                    <LoadingSkeleton />
                  ) : (
                    <>
                      {/* Pitchers */}
                      {getPlayers('away').filter(p => p.isPitcher).length > 0 && (
                        <>
                          <div className="flex items-center gap-2 px-1 py-1">
                            <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">Lanzadores</Badge>
                          </div>
                          {getPlayers('away').filter(p => p.isPitcher).map(player => (
                            <PlayerStatCard
                              key={player.playerId}
                              player={player}
                              teamColor={match.awayTeam.color}
                              expanded={expandedPlayer === player.playerId}
                              onToggle={() => setExpandedPlayer(expandedPlayer === player.playerId ? null : player.playerId)}
                              onStatChange={(eventType, delta) => updatePlayerStat('away', player.playerId, eventType, delta)}
                            />
                          ))}
                        </>
                      )}
                      {/* Batters */}
                      {getPlayers('away').filter(p => !p.isPitcher).length > 0 && (
                        <>
                          <div className="flex items-center gap-2 px-1 py-1 mt-2">
                            <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">Bateadores</Badge>
                          </div>
                          {getPlayers('away').filter(p => !p.isPitcher).map(player => (
                            <PlayerStatCard
                              key={player.playerId}
                              player={player}
                              teamColor={match.awayTeam.color}
                              expanded={expandedPlayer === player.playerId}
                              onToggle={() => setExpandedPlayer(expandedPlayer === player.playerId ? null : player.playerId)}
                              onStatChange={(eventType, delta) => updatePlayerStat('away', player.playerId, eventType, delta)}
                            />
                          ))}
                        </>
                      )}
                      {getPlayers('away').length === 0 && (
                        <div className="text-center py-8 text-sm text-muted-foreground">
                          No hay jugadores en este equipo
                        </div>
                      )}
                    </>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </div>
        </Tabs>

        {/* Footer actions */}
        <div className="border-t bg-white p-3 space-y-2">
          {/* Finalize toggle */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 border">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-xs font-medium">Finalizar partido</p>
                <p className="text-[9px] text-muted-foreground">El resultado se calcula de las estadísticas</p>
              </div>
            </div>
            <button
              onClick={() => setFinalize(!finalize)}
              className={`w-10 h-6 rounded-full transition-colors relative shrink-0 ${
                finalize ? 'bg-green-500' : 'bg-gray-300'
              }`}
            >
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                finalize ? 'translate-x-5' : 'translate-x-1'
              }`} />
            </button>
          </div>

          {hasChanges && (
            <p className="text-xs text-amber-600 text-center">Hay cambios sin guardar</p>
          )}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleClear}
              disabled={saving}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Limpiar
            </Button>
            <div className="flex-1" />
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-green-500 hover:bg-green-600 text-white"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-1" />
              )}
              {saving ? 'Guardando...' : finalize ? 'Guardar y Finalizar' : 'Guardar Estadísticas'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Individual player stat card
function PlayerStatCard({
  player,
  teamColor,
  expanded,
  onToggle,
  onStatChange,
}: {
  player: PlayerStatRow
  teamColor: string
  expanded: boolean
  onToggle: () => void
  onStatChange: (eventType: string, delta: number) => void
}) {
  const eventTypes = player.isPitcher ? PITCHER_EVENT_TYPES : BATTER_EVENT_TYPES
  const hasStats = Object.values(player.stats).some(v => v > 0)
  const totalEvents = Object.values(player.stats).reduce((sum, v) => sum + v, 0)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
    >
      <Card className={`rounded-xl border-0 shadow-sm overflow-hidden ${hasStats ? 'ring-1 ring-green-200' : ''}`}>
        {/* Player header - always visible */}
        <button
          onClick={onToggle}
          className="w-full p-3 flex items-center gap-2 hover:bg-gray-50 transition-colors text-left"
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
            style={{ backgroundColor: teamColor }}
          >
            {player.number || `${player.firstName.charAt(0)}${player.lastName.charAt(0)}`}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-medium truncate">{player.firstName} {player.lastName}</p>
              {player.number > 0 && (
                <span className="text-[10px] text-muted-foreground font-mono">#{player.number}</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="text-[9px] px-1 py-0 h-4">
                {player.position}
              </Badge>
              {hasStats && (
                <span className="text-[10px] text-green-600 font-medium">
                  {totalEvents} registro{totalEvents !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
          {/* Quick stats preview */}
          {hasStats && !expanded && (
            <div className="flex gap-1 shrink-0">
              {Object.entries(player.stats).filter(([, v]) => v > 0).slice(0, 4).map(([key, val]) => (
                <Badge key={key} variant="secondary" className="text-[9px] px-1 py-0 h-4 font-mono">
                  {key}: {val}
                </Badge>
              ))}
              {Object.entries(player.stats).filter(([, v]) => v > 0).length > 4 && (
                <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4">
                  +{Object.entries(player.stats).filter(([, v]) => v > 0).length - 4}
                </Badge>
              )}
            </div>
          )}
          {expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
        </button>

        {/* Expanded stats editor */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-3 pb-3 pt-1 border-t">
                <div className="grid grid-cols-3 gap-2">
                  {eventTypes.map(eventType => {
                    const value = player.stats[eventType.key] || 0
                    return (
                      <div
                        key={eventType.key}
                        className={`flex items-center justify-between p-1.5 rounded-lg border ${
                          value > 0
                            ? 'bg-green-50 border-green-200'
                            : 'bg-gray-50 border-gray-100'
                        }`}
                      >
                        <button
                          onClick={() => onStatChange(eventType.key, -1)}
                          className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors text-xs"
                          disabled={value <= 0}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <div className="text-center min-w-[36px]">
                          <p className="text-xs font-bold">{value}</p>
                          <p className="text-[8px] text-muted-foreground leading-tight" title={eventType.fullLabel}>
                            {eventType.label}
                          </p>
                        </div>
                        <button
                          onClick={() => onStatChange(eventType.key, 1)}
                          className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-green-200 transition-colors text-xs"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <Card key={i} className="rounded-xl border-0 shadow-sm">
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse" />
              <div className="flex-1">
                <div className="h-3.5 w-24 bg-gray-200 rounded animate-pulse mb-1" />
                <div className="h-2.5 w-16 bg-gray-100 rounded animate-pulse" />
              </div>
              <div className="h-4 w-4 bg-gray-200 rounded animate-pulse" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
