'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchPlayers, fetchPlayerDetail, fetchTeams, createPlayer, deletePlayer, type PlayerData, type CreatePlayerInput } from '@/lib/api'
import { useAppStore } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Search, ArrowLeft, Flame, Target, Zap, Shield, Pencil, Plus, Trash2, UserPlus, Database, CheckCircle2, XCircle, Lock } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useToast } from '@/hooks/use-toast'
import Image from 'next/image'
import { PhotoUploader } from '@/components/photo-uploader'
import { useAuth } from '@/lib/auth-context'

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

export default function JugadoresTab() {
  const { isAdmin } = useAuth()
  const { selectedPlayerId, setSelectedPlayerId } = useAppStore()
  const [search, setSearch] = useState('')
  const [positionFilter, setPositionFilter] = useState('Todos')
  const [addOpen, setAddOpen] = useState(false)
  const [migrateOpen, setMigrateOpen] = useState(false)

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
      {/* Search bar + Add/Migrate buttons */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar jugador..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-xl bg-white border-0 shadow-sm"
          />
        </div>
        {isAdmin ? (
          <>
            <Dialog open={migrateOpen} onOpenChange={setMigrateOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-xl h-10 w-10 shrink-0" title="Migrar BD">
                  <Database className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <MigrationDialog onClose={() => setMigrateOpen(false)} />
              </DialogContent>
            </Dialog>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger asChild>
                <Button size="icon" className="rounded-xl bg-green-500 hover:bg-green-600 h-10 w-10 shrink-0">
                  <Plus className="h-5 w-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <AddPlayerDialog onClose={() => setAddOpen(false)} />
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground px-2">
            <Lock className="h-3 w-3" />
            <span>solo admin</span>
          </div>
        )}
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
  const hasStats = (player as any).hasStats === true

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
            {player.photo ? (
              <div className="w-11 h-11 rounded-full overflow-hidden shrink-0">
                <Image src={player.photo} alt={`${player.firstName} ${player.lastName}`} width={44} height={44} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                style={{ backgroundColor: player.teamColor }}
              >
                {initials}
              </div>
            )}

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

            {/* Stats - show dash when no real stats */}
            {!hasStats ? (
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-center">
                  <p className="text-sm font-bold text-muted-foreground">—</p>
                  <p className="text-[10px] text-muted-foreground">{player.isPitcher ? 'ERA' : 'AVG'}</p>
                </div>
              </div>
            ) : player.isPitcher ? (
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
  const { isAdmin } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({
    first_name: '',
    last_name: '',
    nickname: '',
    number: '',
    position: '',
    bat_hand: '',
    throw_hand: '',
    team_id: '',
  })
  const [editPhoto, setEditPhoto] = useState<string | null>(null)

  const { data: player, isLoading } = useQuery({
    queryKey: ['player', playerId],
    queryFn: () => fetchPlayerDetail(playerId),
  })

  // Fetch teams for the team selector in edit form
  const { data: teams } = useQuery({
    queryKey: ['teams'],
    queryFn: fetchTeams,
  })

  const handleOpenEdit = () => {
    if (player) {
      setEditForm({
        first_name: player.firstName,
        last_name: player.lastName,
        nickname: player.nickname || '',
        number: String(player.number || ''),
        position: player.position,
        bat_hand: player.batHand,
        throw_hand: player.throwHand,
        team_id: player.teamId,
      })
      setEditPhoto(player.photo || null)
      setEditOpen(true)
    }
  }

  const handleSaveEdit = async () => {
    try {
      const res = await fetch(`/api/players/${playerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: editForm.first_name,
          last_name: editForm.last_name,
          nickname: editForm.nickname || null,
          number: parseInt(editForm.number) || null,
          position: editForm.position,
          bat_hand: editForm.bat_hand,
          throw_hand: editForm.throw_hand,
          team_id: editForm.team_id,
          photo: editPhoto,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Error al actualizar' }))
        throw new Error(err.error || 'Error al actualizar')
      }
      
      queryClient.invalidateQueries({ queryKey: ['player', playerId] })
      queryClient.invalidateQueries({ queryKey: ['players'] })
      setEditOpen(false)
      toast({ title: 'Jugador actualizado', description: 'Los datos del jugador se guardaron correctamente' })
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'No se pudo actualizar el jugador', variant: 'destructive' })
    }
  }

  const handleDelete = async () => {
    try {
      setDeleteError(null)
      await deletePlayer(playerId)
      queryClient.invalidateQueries({ queryKey: ['players'] })
      onBack()
      toast({ title: 'Jugador eliminado', description: 'El jugador fue eliminado correctamente' })
    } catch (error: any) {
      setDeleteError(error.message)
      toast({ title: 'No se puede eliminar', description: error.message, variant: 'destructive' })
    }
  }

  if (isLoading) return <PlayerDetailSkeleton />
  if (!player) return <div className="p-4 text-center text-muted-foreground">Jugador no encontrado</div>

  const initials = `${player.firstName.charAt(0)}${player.lastName.charAt(0)}`
  const hasStats = (player as any).hasStats === true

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
        {player.photo ? (
          <div className="w-14 h-14 rounded-full overflow-hidden shrink-0">
            <Image src={player.photo} alt={`${player.firstName} ${player.lastName}`} width={56} height={56} className="w-full h-full object-cover" />
          </div>
        ) : (
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl shrink-0"
            style={{ backgroundColor: player.teamColor }}
          >
            {initials}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold">{player.firstName} {player.lastName}</h2>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>#{player.number}</span>
            <span>•</span>
            <span>{POSITION_LABELS[player.position] || player.position}</span>
            <span>•</span>
            <span>Batea: {BATS_LABELS[player.batHand] || player.batHand}</span>
            <span>•</span>
            <span>Lanza: {THROWS_LABELS[player.throwHand] || player.throwHand}</span>
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: player.teamColor }}
            />
            <span className="text-xs text-muted-foreground">{player.teamName}</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Edit button - admin only */}
          {isAdmin ? (
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1" onClick={handleOpenEdit}>
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Editar Jugador</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                {/* Photo uploader */}
                <div className="flex justify-center">
                  <PhotoUploader
                    currentPhoto={editPhoto}
                    onPhotoChange={setEditPhoto}
                    size="md"
                    teamColor={player.teamColor}
                    initials={`${editForm.first_name.charAt(0) || '?'}${editForm.last_name.charAt(0) || '?'}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Nombre</Label>
                    <Input
                      value={editForm.first_name}
                      onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Apellido</Label>
                    <Input
                      value={editForm.last_name}
                      onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Apodo</Label>
                    <Input
                      value={editForm.nickname}
                      onChange={(e) => setEditForm(prev => ({ ...prev, nickname: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Número</Label>
                    <Input
                      type="number"
                      value={editForm.number}
                      onChange={(e) => setEditForm(prev => ({ ...prev, number: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Posición</Label>
                    <Select value={editForm.position} onValueChange={(v) => setEditForm(prev => ({ ...prev, position: v }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="P">Lanzador</SelectItem>
                        <SelectItem value="C">Receptor</SelectItem>
                        <SelectItem value="1B">1B</SelectItem>
                        <SelectItem value="2B">2B</SelectItem>
                        <SelectItem value="3B">3B</SelectItem>
                        <SelectItem value="SS">SS</SelectItem>
                        <SelectItem value="LF">LF</SelectItem>
                        <SelectItem value="CF">CF</SelectItem>
                        <SelectItem value="RF">RF</SelectItem>
                        <SelectItem value="DH">Bateador Designado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Equipo</Label>
                    <Select value={editForm.team_id} onValueChange={(v) => setEditForm(prev => ({ ...prev, team_id: v }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar equipo" />
                      </SelectTrigger>
                      <SelectContent>
                        {(teams || []).map(team => (
                          <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Batea</Label>
                    <Select value={editForm.bat_hand} onValueChange={(v) => setEditForm(prev => ({ ...prev, bat_hand: v }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="R">Derecha</SelectItem>
                        <SelectItem value="L">Zurda</SelectItem>
                        <SelectItem value="S">Switch</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Lanza</Label>
                    <Select value={editForm.throw_hand} onValueChange={(v) => setEditForm(prev => ({ ...prev, throw_hand: v }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="R">Derecha</SelectItem>
                        <SelectItem value="L">Zurda</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button onClick={handleSaveEdit} className="w-full bg-green-500 hover:bg-green-600">
                  Guardar Cambios
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          ) : null}

          {/* Delete button - admin only */}
          {isAdmin ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700">
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Eliminar jugador?</AlertDialogTitle>
                <AlertDialogDescription>
                  ¿Estás seguro de que deseas eliminar a <strong>{player.firstName} {player.lastName}</strong>? 
                  Esta acción no se puede deshacer. Si el jugador tiene estadísticas registradas, no podrá ser eliminado.
                </AlertDialogDescription>
              </AlertDialogHeader>
              {deleteError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                  {deleteError}
                </div>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setDeleteError(null)}>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                  Eliminar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          ) : (
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Lock className="h-3 w-3" />
              <span>solo admin</span>
            </div>
          )}
        </div>
      </div>

      {/* No stats message */}
      {!hasStats && (
        <Card className="rounded-2xl shadow-sm border-0 bg-gray-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm font-medium text-muted-foreground">Sin estadísticas registradas</p>
            <p className="text-xs text-muted-foreground mt-1">Las estadísticas aparecerán cuando se registren datos en los partidos</p>
          </CardContent>
        </Card>
      )}

      {/* Batter Stats - only show detailed stats when there are real stats */}
      {!player.isPitcher && hasStats && (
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

      {/* Pitcher Stats - only show detailed stats when there are real stats */}
      {player.isPitcher && hasStats && (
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
              {player.recentMatches.slice(0, 5).map((match, i) => {
                const isWin = match.isHome
                  ? match.homeScore > match.awayScore
                  : match.awayScore > match.homeScore

                return (
                  <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: match.opponentColor }}
                      />
                      <span className="text-sm">
                        {match.isHome ? 'vs' : '@'} {match.opponentNickname || match.opponent}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">{match.homeScore} - {match.awayScore}</span>
                      <Badge
                        className={`text-[10px] px-1.5 ${
                          isWin ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                        }`}
                      >
                        {isWin ? 'G' : 'P'}
                      </Badge>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </motion.div>
  )
}

// Add Player Dialog Component
function AddPlayerDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    nickname: '',
    number: '',
    position: 'DH',
    bat_hand: 'R',
    throw_hand: 'R',
    team_id: '',
  })
  const [addPhoto, setAddPhoto] = useState<string | null>(null)

  const { data: teams } = useQuery({
    queryKey: ['teams'],
    queryFn: fetchTeams,
  })

  const handleSubmit = async () => {
    if (!form.first_name.trim() || !form.last_name.trim()) {
      toast({ title: 'Campos requeridos', description: 'Nombre y apellido son obligatorios', variant: 'destructive' })
      return
    }
    if (!form.team_id) {
      toast({ title: 'Campo requerido', description: 'Debe seleccionar un equipo', variant: 'destructive' })
      return
    }

    try {
      setSaving(true)
      await createPlayer({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        nickname: form.nickname.trim() || undefined,
        number: parseInt(form.number) || null,
        position: form.position,
        bat_hand: form.bat_hand,
        throw_hand: form.throw_hand,
        team_id: form.team_id,
        photo: addPhoto || undefined,
      })
      
      queryClient.invalidateQueries({ queryKey: ['players'] })
      setAddPhoto(null)
      onClose()
      toast({ title: 'Jugador creado', description: `${form.first_name} ${form.last_name} fue agregado correctamente` })
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'No se pudo crear el jugador', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-green-500" />
          Agregar Jugador
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4 mt-2">
        {/* Photo uploader */}
        <div className="flex justify-center">
          <PhotoUploader
            currentPhoto={addPhoto}
            onPhotoChange={setAddPhoto}
            size="md"
            teamColor="#22c55e"
            initials={`${form.first_name.charAt(0) || '?'}${form.last_name.charAt(0) || '?'}`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Nombre *</Label>
            <Input
              placeholder="Nombre"
              value={form.first_name}
              onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label>Apellido *</Label>
            <Input
              placeholder="Apellido"
              value={form.last_name}
              onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Apodo</Label>
            <Input
              placeholder="Apodo"
              value={form.nickname}
              onChange={(e) => setForm(prev => ({ ...prev, nickname: e.target.value }))}
            />
          </div>
          <div className="space-y-2">
            <Label>Número</Label>
            <Input
              type="number"
              placeholder="#"
              value={form.number}
              onChange={(e) => setForm(prev => ({ ...prev, number: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Posición</Label>
            <Select value={form.position} onValueChange={(v) => setForm(prev => ({ ...prev, position: v }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="P">Lanzador</SelectItem>
                <SelectItem value="C">Receptor</SelectItem>
                <SelectItem value="1B">1B</SelectItem>
                <SelectItem value="2B">2B</SelectItem>
                <SelectItem value="3B">3B</SelectItem>
                <SelectItem value="SS">SS</SelectItem>
                <SelectItem value="LF">LF</SelectItem>
                <SelectItem value="CF">CF</SelectItem>
                <SelectItem value="RF">RF</SelectItem>
                <SelectItem value="DH">Bateador Designado</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Equipo *</Label>
            <Select value={form.team_id} onValueChange={(v) => setForm(prev => ({ ...prev, team_id: v }))}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar equipo" />
              </SelectTrigger>
              <SelectContent>
                {(teams || []).map(team => (
                  <SelectItem key={team.id} value={team.id}>{team.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Batea</Label>
            <Select value={form.bat_hand} onValueChange={(v) => setForm(prev => ({ ...prev, bat_hand: v }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="R">Derecha</SelectItem>
                <SelectItem value="L">Zurda</SelectItem>
                <SelectItem value="S">Switch</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Lanza</Label>
            <Select value={form.throw_hand} onValueChange={(v) => setForm(prev => ({ ...prev, throw_hand: v }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="R">Derecha</SelectItem>
                <SelectItem value="L">Zurda</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button 
          onClick={handleSubmit} 
          className="w-full bg-green-500 hover:bg-green-600"
          disabled={saving}
        >
          {saving ? 'Guardando...' : 'Agregar Jugador'}
        </Button>
      </div>
    </>
  )
}

// Migration Dialog Component - Creates match_events table in Supabase
function MigrationDialog({ onClose }: { onClose: () => void }) {
  const { toast } = useToast()
  const [dbPassword, setDbPassword] = useState('')
  const [migrating, setMigrating] = useState(false)
  const [results, setResults] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleMigrate = async () => {
    if (!dbPassword.trim()) {
      toast({ title: 'Contraseña requerida', description: 'Ingresa la contraseña de la base de datos', variant: 'destructive' })
      return
    }

    try {
      setMigrating(true)
      setError(null)
      setResults(null)

      const res = await fetch('/api/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dbPassword: dbPassword.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Error al ejecutar migración')
        return
      }

      setResults(data.results || [])
      toast({ title: '¡Migración exitosa!', description: 'La tabla match_events fue creada correctamente' })
    } catch (err: any) {
      setError(err.message || 'Error de conexión')
    } finally {
      setMigrating(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Database className="h-5 w-5 text-green-500" />
          Migración de Base de Datos
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4 mt-2">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
          <p className="font-medium mb-1">⚠️ Se creará la tabla <code className="bg-amber-100 px-1 rounded">match_events</code></p>
          <p className="text-xs text-amber-700">
            Esta tabla permite registrar estadísticas individuales de jugadores por partido.
            Sin ella, la restricción de eliminación usa los partidos del equipo como referencia.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Contraseña de Base de Datos</Label>
          <Input
            type="password"
            placeholder="Tu contraseña de PostgreSQL en Supabase"
            value={dbPassword}
            onChange={(e) => setDbPassword(e.target.value)}
          />
          <p className="text-[11px] text-muted-foreground">
            Encuéntrala en: Supabase Dashboard → Settings → Database → Database password
          </p>
        </div>

        {results && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 space-y-1">
            {results.map((r, i) => (
              <p key={i} className="text-sm text-green-700 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {r}
              </p>
            ))}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700 flex items-start gap-1.5">
            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Button
          onClick={handleMigrate}
          className="w-full bg-green-500 hover:bg-green-600"
          disabled={migrating || !dbPassword.trim()}
        >
          {migrating ? 'Ejecutando migración...' : 'Ejecutar Migración'}
        </Button>
      </div>
    </>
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
