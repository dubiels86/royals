'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/lib/auth-context'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogCancel as AlertDialogCancelBtn, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import {
  Settings, Users, UserPlus, Shield, Pencil, Trash2, Mail,
  Lock, CheckCircle2, XCircle, AlertCircle, Loader2,
  ChevronDown, ChevronUp, Eye, EyeOff, FileText, Database,
  Clock, Activity
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface UserData {
  id: string
  userId: string | null
  email: string
  name: string
  avatarUrl: string | null
  teamId: string | null
  team: {
    id: string
    name: string
    nickname: string
    color: string
    logo: string | null
  } | null
  role: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

interface TeamData {
  id: string
  name: string
  nickname: string
  color: string
  logo: string | null
}

interface AuditLogEntry {
  id: string
  user_email: string
  user_role: string
  action: string
  resource_type: string
  resource_id: string | null
  details: Record<string, any>
  team_id: string | null
  created_at: string
}

async function fetchUsers(): Promise<UserData[]> {
  const res = await fetch('/api/users')
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error al obtener usuarios' }))
    throw new Error(err.error || 'Error al obtener usuarios')
  }
  return res.json()
}

async function fetchTeams(): Promise<TeamData[]> {
  const res = await fetch('/api/teams')
  if (!res.ok) throw new Error('Error al obtener equipos')
  return res.json()
}

async function fetchAuditLogs(limit = 50): Promise<{ logs: AuditLogEntry[]; total: number; tableExists: boolean }> {
  const res = await fetch(`/api/audit-logs?limit=${limit}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Error al obtener auditoría' }))
    throw new Error(err.error || 'Error al obtener auditoría')
  }
  return res.json()
}

export default function AjustesTab() {
  const { isAdmin, isSuperAdmin, isTeamAdmin, userTeamId, isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-12 text-center"
      >
        <Lock className="h-12 w-12 text-gray-300 dark:text-gray-600 mb-3" />
        <h3 className="text-lg font-bold text-gray-400 dark:text-gray-500">Acceso Restringido</h3>
        <p className="text-sm text-muted-foreground mt-1">Inicia sesión para ver los ajustes</p>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Admin Info Card */}
      <AdminInfoCard />

      {/* User Management - Super Admin only */}
      {isSuperAdmin && <UserManagementSection />}

      {/* Team Admin Info */}
      {isTeamAdmin && <TeamAdminInfoSection />}

      {/* Audit Trail - Super Admin only */}
      {isSuperAdmin && <AuditLogSection />}
    </motion.div>
  )
}

function AdminInfoCard() {
  const { userName, userEmail, isSuperAdmin, isTeamAdmin, userTeamId } = useAuth()
  const { data: teams } = useQuery({
    queryKey: ['teams'],
    queryFn: fetchTeams,
  })
  const myTeam = teams?.find(t => t.id === userTeamId)

  return (
    <Card className="rounded-2xl shadow-sm border-0">
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isSuperAdmin ? 'bg-green-100 dark:bg-green-900/40' : 'bg-blue-100 dark:bg-blue-900/40'}`}>
            {isSuperAdmin ? (
              <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
            ) : (
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-bold">{userName}</h3>
            <p className="text-xs text-muted-foreground">{userEmail}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isSuperAdmin ? (
            <Badge className="bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40">
              <Shield className="h-3 w-3 mr-1" />
              Super Admin
            </Badge>
          ) : (
            <Badge className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 hover:bg-green-100 dark:hover:bg-blue-900/40">
              <Users className="h-3 w-3 mr-1" />
              Administrador de Equipo
            </Badge>
          )}
          {myTeam && (
            <Badge variant="outline" className="text-xs">
              <div className="w-2 h-2 rounded-full mr-1" style={{ backgroundColor: myTeam.color }} />
              {myTeam.name}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function TeamAdminInfoSection() {
  const { userTeamId } = useAuth()
  const { data: teams } = useQuery({
    queryKey: ['teams'],
    queryFn: fetchTeams,
  })
  const myTeam = teams?.find(t => t.id === userTeamId)

  return (
    <Card className="rounded-2xl shadow-sm border-0">
      <CardHeader className="pb-3 pt-4 px-4">
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <Users className="h-4 w-4 text-blue-500" />
          Mi Equipo
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {myTeam ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: myTeam.color }}>
                {myTeam.nickname?.charAt(0) || myTeam.name.charAt(0)}
              </div>
              <div>
                <p className="font-semibold">{myTeam.name}</p>
                <p className="text-xs text-muted-foreground">{myTeam.nickname}</p>
              </div>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/30 rounded-xl p-3 text-sm text-blue-700 dark:text-blue-400">
              <p>Puedes gestionar los jugadores y estadísticas de tu equipo.</p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No tienes equipo asignado</p>
        )}
      </CardContent>
    </Card>
  )
}

// Audit Log Section
function AuditLogSection() {
  const { isSuperAdmin } = useAuth()
  const [showMigration, setShowMigration] = useState(false)
  const [migrating, setMigrating] = useState(false)
  const [dbPassword, setDbPassword] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => fetchAuditLogs(50),
  })

  const handleMigrate = async () => {
    if (!dbPassword.trim()) return
    try {
      setMigrating(true)
      const res = await fetch('/api/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dbPassword: dbPassword.trim() }),
      })
      const result = await res.json()
      if (result.success) {
        setShowMigration(false)
        setDbPassword('')
        window.location.reload()
      } else {
        alert(`Error: ${result.error}`)
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`)
    } finally {
      setMigrating(false)
    }
  }

  const logs = data?.logs || []
  const tableExists = data?.tableExists !== false
  const total = data?.total || 0

  // Action labels in Spanish
  const ACTION_LABELS: Record<string, string> = {
    CREATE: 'Crear',
    UPDATE: 'Editar',
    DELETE: 'Eliminar',
    CREATE_USER: 'Crear Usuario',
    UPDATE_USER: 'Editar Usuario',
    DEACTIVATE_USER: 'Desactivar Usuario',
    SAVE_STATS: 'Guardar Estadísticas',
    FINALIZE_GAME: 'Finalizar Partido',
    DELETE_STATS: 'Eliminar Estadísticas',
    UPDATE_GAME: 'Editar Partido',
  }

  const RESOURCE_LABELS: Record<string, string> = {
    player: 'Jugador',
    user: 'Usuario',
    match_event: 'Estadísticas',
    game: 'Partido',
  }

  const getActionColor = (action: string) => {
    if (action.startsWith('CREATE')) return 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400'
    if (action.startsWith('UPDATE') || action === 'SAVE_STATS') return 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400'
    if (action.startsWith('DELETE') || action.startsWith('DEACTIVATE')) return 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'
    if (action === 'FINALIZE_GAME') return 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400'
    return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
  }

  return (
    <Card className="rounded-2xl shadow-sm border-0">
      <CardHeader className="pb-3 pt-4 px-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Activity className="h-4 w-4 text-green-500" />
            Registro de Actividad
          </CardTitle>
          <span className="text-[10px] text-muted-foreground">
            {total} registro{total !== 1 ? 's' : ''}
          </span>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        {!tableExists ? (
          <div className="space-y-3">
            <div className="bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3 text-sm text-amber-700 dark:text-amber-400">
              <p className="font-medium">Tabla de auditoría no encontrada</p>
              <p className="text-xs mt-1">Se necesita crear la tabla en la base de datos para habilitar el rastreo de cambios.</p>
            </div>
            {isSuperAdmin && (
              <>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowMigration(true)}
                >
                  <Database className="h-4 w-4 mr-2" />
                  Crear Tabla de Auditoría
                </Button>
                <Dialog open={showMigration} onOpenChange={setShowMigration}>
                  <DialogContent className="max-w-sm">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Database className="h-5 w-5 text-green-500" />
                        Migración de Base de Datos
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 mt-2">
                      <div className="bg-amber-50 dark:bg-amber-900/30 rounded-xl p-3 text-xs text-amber-700 dark:text-amber-400">
                        Se creará la tabla <code className="font-mono bg-amber-100 dark:bg-amber-900/40 px-1">audit_logs</code> en tu base de datos Supabase para rastrear los cambios realizados por los administradores.
                      </div>
                      <div className="space-y-2">
                        <Label>Contraseña de la Base de Datos</Label>
                        <Input
                          type="password"
                          placeholder="Contraseña de Supabase DB"
                          value={dbPassword}
                          onChange={(e) => setDbPassword(e.target.value)}
                        />
                        <p className="text-[10px] text-muted-foreground">
                          La encuentras en Supabase Dashboard → Settings → Database
                        </p>
                      </div>
                      <Button
                        onClick={handleMigrate}
                        className="w-full bg-green-500 hover:bg-green-600"
                        disabled={migrating || !dbPassword.trim()}
                      >
                        {migrating ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Migrando...
                          </>
                        ) : (
                          <>
                            <Database className="h-4 w-4 mr-2" />
                            Ejecutar Migración
                          </>
                        )}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </>
            )}
          </div>
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 w-full rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-4 text-sm text-red-500 dark:text-red-400">{error.message}</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            <FileText className="h-8 w-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
            <p>No hay registros de actividad</p>
            <p className="text-xs mt-1">Los cambios que hagas aparecerán aquí</p>
          </div>
        ) : (
          <ScrollArea className="max-h-96">
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {logs.map((log) => (
                  <motion.div
                    key={log.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="p-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700 transition-colors"
                  >
                    <div className="flex items-start gap-2">
                      {/* Action badge */}
                      <Badge className={`text-[9px] px-1.5 py-0 shrink-0 ${getActionColor(log.action)}`}>
                        {ACTION_LABELS[log.action] || log.action}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium truncate">
                            {RESOURCE_LABELS[log.resource_type] || log.resource_type}
                          </span>
                          {log.details?.name && (
                            <span className="text-xs text-muted-foreground truncate">
                              — {log.details.name}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            <Mail className="h-2.5 w-2.5" />
                            {log.user_email}
                          </span>
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            <Clock className="h-2.5 w-2.5" />
                            {format(new Date(log.created_at), "d MMM, HH:mm", { locale: es })}
                          </span>
                        </div>
                        {/* Show key details */}
                        {log.details && Object.keys(log.details).length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {Object.entries(log.details)
                              .filter(([k]) => !['name'].includes(k))
                              .slice(0, 4)
                              .map(([key, value]) => (
                                <span key={key} className="text-[8px] bg-gray-50 dark:bg-gray-800 px-1.5 py-0.5 rounded text-muted-foreground font-mono">
                                  {key}: {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                                </span>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}

function UserManagementSection() {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [addOpen, setAddOpen] = useState(false)
  const [editUser, setEditUser] = useState<UserData | null>(null)
  const [showInactive, setShowInactive] = useState(false)

  const { data: users, isLoading, error } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
  })

  const { data: teams } = useQuery({
    queryKey: ['teams'],
    queryFn: fetchTeams,
  })

  const activeUsers = users?.filter(u => u.isActive) || []
  const inactiveUsers = users?.filter(u => !u.isActive) || []
  const displayUsers = showInactive ? [...activeUsers, ...inactiveUsers] : activeUsers

  if (error) {
    return (
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 p-3 rounded-xl">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm">Error al cargar usuarios: {error.message}</span>
          </div>
          <Button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['users'] })}
            variant="outline"
            className="w-full mt-3"
          >
            Reintentar
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card className="rounded-2xl shadow-sm border-0">
        <CardHeader className="pb-3 pt-4 px-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Users className="h-4 w-4 text-green-500" />
              Gestión de Usuarios
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                className="rounded-xl bg-green-500 hover:bg-green-600 h-8 w-8"
                onClick={() => setAddOpen(true)}
              >
                <UserPlus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="bg-green-50 dark:bg-green-900/30 rounded-xl p-3 text-center">
              <p className="text-lg font-bold text-green-700 dark:text-green-400">{activeUsers.filter(u => u.role === 'team_admin').length}</p>
              <p className="text-[10px] text-green-600 dark:text-green-400">Admins de Equipo</p>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/30 rounded-xl p-3 text-center">
              <p className="text-lg font-bold text-blue-700 dark:text-blue-400">{activeUsers.filter(u => u.role === 'super_admin').length}</p>
              <p className="text-[10px] text-blue-600 dark:text-blue-400">Super Admins</p>
            </div>
          </div>

          {/* Toggle inactive */}
          {inactiveUsers.length > 0 && (
            <button
              onClick={() => setShowInactive(!showInactive)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs text-muted-foreground hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg mb-2"
            >
              <span>{showInactive ? 'Ocultar' : 'Mostrar'} inactivos ({inactiveUsers.length})</span>
              {showInactive ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
          )}

          {/* User list */}
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-16 w-full rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
              ))}
            </div>
          ) : displayUsers.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground text-sm">
              No hay usuarios registrados. Agrega el primer administrador de equipo.
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence mode="popLayout">
                {displayUsers.map((user) => (
                  <UserCard
                    key={user.id}
                    user={user}
                    teams={teams || []}
                    onEdit={() => setEditUser(user)}
                    onRefresh={() => queryClient.invalidateQueries({ queryKey: ['users'] })}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add User Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <AddUserDialog
            teams={teams || []}
            onClose={() => setAddOpen(false)}
            onSaved={() => {
              queryClient.invalidateQueries({ queryKey: ['users'] })
              setAddOpen(false)
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={!!editUser} onOpenChange={(v) => !v && setEditUser(null)}>
        <DialogContent className="max-w-md">
          {editUser && (
            <EditUserDialog
              user={editUser}
              teams={teams || []}
              onClose={() => setEditUser(null)}
              onSaved={() => {
                queryClient.invalidateQueries({ queryKey: ['users'] })
                setEditUser(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function UserCard({ user, teams, onEdit, onRefresh }: {
  user: UserData
  teams: TeamData[]
  onEdit: () => void
  onRefresh: () => void
}) {
  const { toast } = useToast()
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    try {
      setDeleting(true)
      const res = await fetch(`/api/users/${user.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Error al eliminar' }))
        throw new Error(err.error || 'Error al eliminar')
      }
      toast({ title: 'Usuario desactivado', description: 'El usuario fue desactivado correctamente' })
      onRefresh()
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } finally {
      setDeleting(false)
    }
  }

  const team = teams.find(t => t.id === user.teamId)

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -5 }}
      className={`p-3 rounded-xl border ${user.isActive ? 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800' : 'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-700 opacity-60'}`}
    >
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
          user.role === 'super_admin' ? 'bg-green-100 dark:bg-green-900/40' : 'bg-blue-100 dark:bg-blue-900/40'
        }`}>
          {user.role === 'super_admin' ? (
            <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
          ) : (
            <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            {!user.isActive && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400">Inactivo</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <Mail className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground truncate">{user.email}</span>
          </div>
          {team && (
            <div className="flex items-center gap-1 mt-0.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: team.color }} />
              <span className="text-xs text-muted-foreground">{team.name}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onEdit}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
          </button>
          {user.role !== 'super_admin' && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                  disabled={deleting}
                >
                  <Trash2 className="h-3.5 w-3.5 text-red-500 dark:text-red-400" />
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Desactivar usuario?</AlertDialogTitle>
                  <AlertDialogDescription>
                    ¿Estás seguro de que deseas desactivar a <strong>{user.name}</strong>?
                    El usuario no podrá iniciar sesión.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                    Desactivar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>
    </motion.div>
  )
}

function AddUserDialog({ teams, onClose, onSaved }: {
  teams: TeamData[]
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({
    email: '',
    name: '',
    password: '',
    team_id: '',
    role: 'team_admin' as string,
  })

  const handleSubmit = async () => {
    if (!form.email.trim() || !form.name.trim() || !form.password.trim()) {
      toast({ title: 'Campos requeridos', description: 'Correo, nombre y contraseña son obligatorios', variant: 'destructive' })
      return
    }

    if (form.role === 'team_admin' && !form.team_id) {
      toast({ title: 'Campo requerido', description: 'Debe seleccionar un equipo para el administrador', variant: 'destructive' })
      return
    }

    try {
      setSaving(true)
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email.trim(),
          name: form.name.trim(),
          password: form.password.trim(),
          team_id: form.team_id || null,
          role: form.role,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Error al crear usuario' }))
        throw new Error(err.error || 'Error al crear usuario')
      }

      toast({ title: 'Usuario creado', description: `${form.name} fue creado correctamente` })
      onSaved()
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-green-500" />
          Agregar Usuario
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4 mt-2">
        <div className="space-y-2">
          <Label>Nombre *</Label>
          <Input
            placeholder="Nombre completo"
            value={form.name}
            onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
          />
        </div>

        <div className="space-y-2">
          <Label>Correo electrónico *</Label>
          <Input
            type="email"
            placeholder="correo@ejemplo.com"
            value={form.email}
            onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
          />
        </div>

        <div className="space-y-2">
          <Label>Contraseña *</Label>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              placeholder="Contraseña"
              value={form.password}
              onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Rol</Label>
            <Select value={form.role} onValueChange={(v) => setForm(prev => ({ ...prev, role: v, team_id: v === 'super_admin' ? '' : prev.team_id }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="team_admin">Admin de Equipo</SelectItem>
                <SelectItem value="super_admin">Super Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.role === 'team_admin' && (
            <div className="space-y-2">
              <Label>Equipo *</Label>
              <Select value={form.team_id} onValueChange={(v) => setForm(prev => ({ ...prev, team_id: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar equipo" />
                </SelectTrigger>
                <SelectContent>
                  {teams.map(team => (
                    <SelectItem key={team.id} value={team.id}>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: team.color }} />
                        {team.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <Button
          onClick={handleSubmit}
          className="w-full bg-green-500 hover:bg-green-600"
          disabled={saving}
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Guardando...
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4 mr-2" />
              Crear Usuario
            </>
          )}
        </Button>
      </div>
    </>
  )
}

function EditUserDialog({ user, teams, onClose, onSaved }: {
  user: UserData
  teams: TeamData[]
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({
    email: user.email,
    name: user.name,
    password: '',
    team_id: user.teamId || '',
    role: user.role,
    is_active: user.isActive,
  })

  const handleSubmit = async () => {
    if (!form.email.trim() || !form.name.trim()) {
      toast({ title: 'Campos requeridos', description: 'Correo y nombre son obligatorios', variant: 'destructive' })
      return
    }

    try {
      setSaving(true)
      const body: any = {
        email: form.email.trim(),
        name: form.name.trim(),
        team_id: form.role === 'super_admin' ? null : (form.team_id || null),
        role: form.role,
        is_active: form.is_active,
      }

      // Only include password if changing it
      if (form.password.trim()) {
        body.password = form.password.trim()
      }

      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Error al actualizar' }))
        throw new Error(err.error || 'Error al actualizar')
      }

      toast({ title: 'Usuario actualizado', description: 'Los datos se guardaron correctamente' })
      onSaved()
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Pencil className="h-5 w-5 text-green-500" />
          Editar Usuario
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4 mt-2">
        <div className="space-y-2">
          <Label>Nombre *</Label>
          <Input
            placeholder="Nombre completo"
            value={form.name}
            onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
          />
        </div>

        <div className="space-y-2">
          <Label>Correo electrónico *</Label>
          <Input
            type="email"
            placeholder="correo@ejemplo.com"
            value={form.email}
            onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
          />
        </div>

        <div className="space-y-2">
          <Label>Nueva Contraseña (dejar vacío para mantener)</Label>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              placeholder="Nueva contraseña"
              value={form.password}
              onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Rol</Label>
            <Select value={form.role} onValueChange={(v) => setForm(prev => ({ ...prev, role: v, team_id: v === 'super_admin' ? '' : prev.team_id }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="team_admin">Admin de Equipo</SelectItem>
                <SelectItem value="super_admin">Super Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {form.role === 'team_admin' && (
            <div className="space-y-2">
              <Label>Equipo *</Label>
              <Select value={form.team_id} onValueChange={(v) => setForm(prev => ({ ...prev, team_id: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar equipo" />
                </SelectTrigger>
                <SelectContent>
                  {teams.map(team => (
                    <SelectItem key={team.id} value={team.id}>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: team.color }} />
                        {team.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
          <div>
            <Label className="text-sm">Usuario Activo</Label>
            <p className="text-xs text-muted-foreground">Los usuarios inactivos no pueden iniciar sesión</p>
          </div>
          <Switch
            checked={form.is_active}
            onCheckedChange={(v) => setForm(prev => ({ ...prev, is_active: v }))}
          />
        </div>

        <Button
          onClick={handleSubmit}
          className="w-full bg-green-500 hover:bg-green-600"
          disabled={saving}
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Guardando...
            </>
          ) : (
            'Guardar Cambios'
          )}
        </Button>
      </div>
    </>
  )
}
