'use client'

import { useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Cloud, Database, CheckCircle2, XCircle, Loader2, ArrowRight, ArrowLeft, ExternalLink, RefreshCw, Table, Upload } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

type Step = 'credentials' | 'connect' | 'schema' | 'seed' | 'done'

interface SetupState {
  url: string
  serviceKey: string
  anonKey: string
  step: Step
  connectionOk: boolean
  tables: string[]
  missingTables: string[]
  hasData: boolean
  seedResult: { teams: number; players: number; matches: number } | null
  error: string | null
  loading: boolean
}

const INITIAL_STATE: SetupState = {
  url: '',
  serviceKey: '',
  anonKey: '',
  step: 'credentials',
  connectionOk: false,
  tables: [],
  missingTables: [],
  hasData: false,
  seedResult: null,
  error: null,
  loading: false,
}

const EXPECTED_TABLES = ['leagues', 'teams', 'players', 'matches', 'match_events']

const TABLE_LABELS: Record<string, string> = {
  leagues: 'Ligas',
  teams: 'Equipos',
  players: 'Jugadores',
  matches: 'Partidos',
  match_events: 'Eventos de Partido',
}

export default function SupabaseSetupWizard({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [state, setState] = useState<SetupState>(INITIAL_STATE)
  const queryClient = useQueryClient()

  const reset = useCallback(() => setState(INITIAL_STATE), [])

  const testConnection = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null, step: 'connect' }))

    try {
      const res = await fetch('/api/supabase-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: state.url,
          serviceKey: state.serviceKey,
          anonKey: state.anonKey,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setState(s => ({
          ...s,
          loading: false,
          step: 'credentials',
          error: data.error || 'Error al conectar',
        }))
        return
      }

      setState(s => ({
        ...s,
        loading: false,
        connectionOk: data.connection,
        tables: data.tables || [],
        missingTables: data.missingTables || [],
        hasData: data.hasData || false,
        step: 'schema',
      }))

      // Refresh the status query
      queryClient.invalidateQueries({ queryKey: ['supabase-status'] })
    } catch (err) {
      setState(s => ({
        ...s,
        loading: false,
        step: 'credentials',
        error: 'Error de red. Verifica la URL.',
      }))
    }
  }, [state.url, state.serviceKey, state.anonKey, queryClient])

  const runSeed = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null, step: 'seed' }))

    try {
      const res = await fetch('/api/supabase-seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: state.url,
          serviceKey: state.serviceKey,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setState(s => ({
          ...s,
          loading: false,
          step: 'schema',
          error: data.error || 'Error al sembrar datos',
        }))
        return
      }

      setState(s => ({
        ...s,
        loading: false,
        seedResult: data.stats,
        step: 'done',
      }))

      // Refresh all queries
      queryClient.invalidateQueries()
    } catch (err) {
      setState(s => ({
        ...s,
        loading: false,
        step: 'schema',
        error: 'Error de red al sembrar datos',
      }))
    }
  }, [state.url, state.serviceKey, queryClient])

  const handleClose = useCallback(() => {
    onOpenChange(false)
    // Don't reset state immediately so user can see completion
    setTimeout(reset, 300)
  }, [onOpenChange, reset])

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Cloud className="h-5 w-5 text-green-500" />
            Conectar a Supabase
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {/* STEP 1: Credentials */}
          {state.step === 'credentials' && (
            <motion.div
              key="credentials"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <Card className="rounded-xl border-0 bg-green-50">
                <CardContent className="p-3">
                  <p className="text-xs text-green-700">
                    Ingresa las credenciales de tu proyecto Supabase existente. La app se adaptará automáticamente a la estructura de tu base de datos.
                  </p>
                </CardContent>
              </Card>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    URL del Proyecto
                  </label>
                  <Input
                    placeholder="https://xxx.supabase.co"
                    value={state.url}
                    onChange={e => setState(s => ({ ...s, url: e.target.value }))}
                    className="text-sm h-9"
                    type="url"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Service Role Key
                  </label>
                  <Input
                    placeholder="eyJhbGciOiJIUzI1NiIs..."
                    value={state.serviceKey}
                    onChange={e => setState(s => ({ ...s, serviceKey: e.target.value }))}
                    className="text-sm h-9 font-mono"
                    type="password"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">
                    Anon Key (opcional)
                  </label>
                  <Input
                    placeholder="eyJhbGciOiJIUzI1NiIs..."
                    value={state.anonKey}
                    onChange={e => setState(s => ({ ...s, anonKey: e.target.value }))}
                    className="text-sm h-9 font-mono"
                    type="password"
                  />
                </div>
              </div>

              {state.error && (
                <Card className="rounded-xl border-0 bg-red-50">
                  <CardContent className="p-3 flex items-start gap-2">
                    <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-700">{state.error}</p>
                  </CardContent>
                </Card>
              )}

              <div className="flex items-center justify-between">
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-green-600 hover:underline flex items-center gap-1"
                >
                  <ExternalLink className="h-3 w-3" />
                  Ir a Supabase
                </a>
                <Button
                  onClick={testConnection}
                  disabled={!state.url || !state.serviceKey || state.loading}
                  className="bg-green-500 hover:bg-green-600 text-white text-sm h-9"
                >
                  {state.loading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      Conectando...
                    </>
                  ) : (
                    <>
                      Conectar
                      <ArrowRight className="h-4 w-4 ml-1" />
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Connecting animation */}
          {state.step === 'connect' && state.loading && (
            <motion.div
              key="connect"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-8 space-y-4"
            >
              <div className="relative">
                <Cloud className="h-12 w-12 text-green-500 animate-pulse" />
                <Loader2 className="h-5 w-5 text-green-600 absolute -bottom-1 -right-1 animate-spin" />
              </div>
              <p className="text-sm text-muted-foreground">Conectando a Supabase...</p>
              <p className="text-xs text-muted-foreground">Guardando credenciales y probando conexión</p>
            </motion.div>
          )}

          {/* STEP 3: Schema Discovery */}
          {state.step === 'schema' && (
            <motion.div
              key="schema"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              {/* Connection Status */}
              <Card className={`rounded-xl border-0 ${state.connectionOk ? 'bg-green-50' : 'bg-red-50'}`}>
                <CardContent className="p-3 flex items-center gap-2">
                  {state.connectionOk ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                      <p className="text-xs text-green-700 font-medium">Conexión exitosa</p>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-red-500" />
                      <p className="text-xs text-red-700 font-medium">No se pudo conectar</p>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Tables Found */}
              <Card className="rounded-xl">
                <CardContent className="p-3">
                  <h4 className="text-sm font-bold mb-2 flex items-center gap-1.5">
                    <Table className="h-4 w-4 text-green-500" />
                    Tablas Detectadas
                  </h4>
                  <div className="space-y-1.5">
                    {EXPECTED_TABLES.map(table => {
                      const exists = state.tables.includes(table)
                      return (
                        <div key={table} className="flex items-center justify-between py-1">
                          <div className="flex items-center gap-2">
                            {exists ? (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-400" />
                            )}
                            <span className="text-xs font-medium">{TABLE_LABELS[table]}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{table}</span>
                          </div>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] ${exists ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}
                          >
                            {exists ? 'Existe' : 'Falta'}
                          </Badge>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              {state.missingTables.length > 0 && (
                <Card className="rounded-xl border-0 bg-amber-50">
                  <CardContent className="p-3 space-y-2">
                    <p className="text-xs text-amber-700 font-medium">
                      Faltan {state.missingTables.length} tabla(s)
                    </p>
                    <p className="text-xs text-amber-600">
                      Ejecuta el siguiente SQL en el <strong>SQL Editor</strong> de tu proyecto Supabase para crear las tablas:
                    </p>
                    <div className="bg-gray-900 text-green-400 p-2 rounded-lg text-[10px] font-mono overflow-x-auto max-h-32 overflow-y-auto">
                      <pre>{`-- Copia y ejecuta en Supabase SQL Editor
CREATE TABLE IF NOT EXISTS leagues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  season TEXT NOT NULL,
  logo TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#22c55e',
  logo TEXT,
  league_id UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  number INTEGER NOT NULL,
  position TEXT NOT NULL,
  bats TEXT NOT NULL DEFAULT 'R',
  throws TEXT NOT NULL DEFAULT 'R',
  birth_date DATE,
  nationality TEXT,
  photo TEXT,
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round INTEGER NOT NULL,
  date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'SCHEDULED',
  home_score INTEGER NOT NULL DEFAULT 0,
  away_score INTEGER NOT NULL DEFAULT 0,
  home_hits INTEGER NOT NULL DEFAULT 0,
  away_hits INTEGER NOT NULL DEFAULT 0,
  home_errors INTEGER NOT NULL DEFAULT 0,
  away_errors INTEGER NOT NULL DEFAULT 0,
  innings INTEGER NOT NULL DEFAULT 9,
  home_team_id UUID NOT NULL REFERENCES teams(id),
  away_team_id UUID NOT NULL REFERENCES teams(id),
  league_id UUID NOT NULL REFERENCES leagues(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS match_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  inning INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS (public read)
ALTER TABLE leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read leagues" ON leagues FOR SELECT USING (true);
CREATE POLICY "Public read teams" ON teams FOR SELECT USING (true);
CREATE POLICY "Public read players" ON players FOR SELECT USING (true);
CREATE POLICY "Public read matches" ON matches FOR SELECT USING (true);
CREATE POLICY "Public read match_events" ON match_events FOR SELECT USING (true);`}</pre>
                    </div>
                    <p className="text-[10px] text-amber-600">
                      Luego vuelve y haz clic en &quot;Reconectar&quot; para verificar.
                    </p>
                  </CardContent>
                </Card>
              )}

              {state.hasData && (
                <Card className="rounded-xl border-0 bg-blue-50">
                  <CardContent className="p-3">
                    <p className="text-xs text-blue-700">
                      La base de datos ya contiene datos. Puedes usar los datos existentes o re-sembrar.
                    </p>
                    <Button
                      onClick={() => {
                        setState(s => ({
                          ...s,
                          step: 'done',
                          seedResult: { teams: 0, players: 0, matches: 0 },
                        }))
                        queryClient.invalidateQueries()
                      }}
                      className="mt-2 w-full bg-blue-500 hover:bg-blue-600 text-white text-xs h-8"
                    >
                      Usar Datos Existentes
                    </Button>
                  </CardContent>
                </Card>
              )}

              {state.error && (
                <Card className="rounded-xl border-0 bg-red-50">
                  <CardContent className="p-3 flex items-start gap-2">
                    <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-700">{state.error}</p>
                  </CardContent>
                </Card>
              )}

              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  onClick={() => setState(s => ({ ...s, step: 'credentials', error: null }))}
                  className="text-sm h-9"
                >
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Atrás
                </Button>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={testConnection}
                    disabled={state.loading}
                    className="text-sm h-9"
                  >
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Reconectar
                  </Button>
                  {state.tables.length > 0 && (
                    <Button
                      onClick={runSeed}
                      disabled={state.loading}
                      className="bg-green-500 hover:bg-green-600 text-white text-sm h-9"
                    >
                      {state.loading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                          Sembrando...
                        </>
                      ) : state.hasData ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-1" />
                          Re-sembrar
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4 mr-1" />
                          Sembrar Datos
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Seeding animation */}
          {state.step === 'seed' && state.loading && (
            <motion.div
              key="seed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-8 space-y-4"
            >
              <div className="relative">
                <Database className="h-12 w-12 text-green-500 animate-pulse" />
                <Loader2 className="h-5 w-5 text-green-600 absolute -bottom-1 -right-1 animate-spin" />
              </div>
              <p className="text-sm text-muted-foreground">Sembrando datos de la liga...</p>
              <div className="w-48 bg-gray-200 rounded-full h-2">
                <motion.div
                  className="bg-green-500 h-2 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 8, ease: 'linear' }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Creando equipos, jugadores y partidos</p>
            </motion.div>
          )}

          {/* STEP 5: Done */}
          {state.step === 'done' && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="flex flex-col items-center py-4 space-y-3">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-lg font-bold text-green-700">Conexión Exitosa</h3>
                <p className="text-xs text-muted-foreground text-center">
                  La app está conectada a tu base de datos Supabase
                </p>
              </div>

              {state.seedResult && (
                <Card className="rounded-xl">
                  <CardContent className="p-3">
                    <h4 className="text-sm font-bold mb-2">Datos Cargados</h4>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="text-center p-2 bg-green-50 rounded-lg">
                        <p className="text-lg font-bold text-green-700">{state.seedResult.teams}</p>
                        <p className="text-[10px] text-muted-foreground">Equipos</p>
                      </div>
                      <div className="text-center p-2 bg-green-50 rounded-lg">
                        <p className="text-lg font-bold text-green-700">{state.seedResult.players}</p>
                        <p className="text-[10px] text-muted-foreground">Jugadores</p>
                      </div>
                      <div className="text-center p-2 bg-green-50 rounded-lg">
                        <p className="text-lg font-bold text-green-700">{state.seedResult.matches}</p>
                        <p className="text-[10px] text-muted-foreground">Partidos</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Button
                onClick={handleClose}
                className="w-full bg-green-500 hover:bg-green-600 text-white text-sm h-10"
              >
                Comenzar a Usar la App
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-1.5 pt-2 border-t">
          {['credentials', 'schema', 'seed', 'done'].map((s, i) => {
            const stepNames = ['Credenciales', 'Esquema', 'Datos', 'Listo']
            const currentIdx = ['credentials', 'schema', 'seed', 'done'].indexOf(state.step)
            // Map connect to schema index
            const activeIdx = state.step === 'connect' ? 0 : currentIdx
            const isCompleted = i < activeIdx
            const isCurrent = i === activeIdx

            return (
              <div key={s} className="flex items-center gap-1.5">
                <div
                  className={`w-2 h-2 rounded-full transition-all ${
                    isCompleted ? 'bg-green-500' : isCurrent ? 'bg-green-400 scale-125' : 'bg-gray-200'
                  }`}
                />
                <span className={`text-[10px] ${isCurrent ? 'text-green-600 font-medium' : 'text-muted-foreground'}`}>
                  {stepNames[i]}
                </span>
              </div>
            )
          })}
        </div>
      </DialogContent>
    </Dialog>
  )
}
