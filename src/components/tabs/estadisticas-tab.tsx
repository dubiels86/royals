'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchStats } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { BarChart3, Target, Flame, Zap, Shield, Trophy, Home, Plane, Users } from 'lucide-react'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'

const CHART_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']

const POSITION_LABELS: Record<string, string> = {
  P: 'Lanzador',
  C: 'Receptor',
  '1B': '1B',
  '2B': '2B',
  '3B': '3B',
  SS: 'SS',
  LF: 'LF',
  CF: 'CF',
  RF: 'RF',
  DH: 'DH',
}

export default function EstadisticasTab() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
  })

  if (isLoading) return <EstadisticasSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar estadísticas</div>
  if (!data) return null

  const {
    totalRuns, totalHits, totalHR, totalStrikeouts, totalWalks,
    avgRunsPerGame, avgHitsPerGame, matchesPlayed, totalMatches,
    topBattingAvg, topHR, topRBI, topSB,
    topERA, topStrikeouts, topSaves,
    runsByPosition, homeWinPct, awayWinPct,
  } = data

  // Check if there are any real player stats at all
  const hasPlayerStats = topBattingAvg.length > 0 || topHR.length > 0 || topERA.length > 0

  // Prepare chart data for top AVG
  const avgChartData = topBattingAvg.slice(0, 8).map(s => ({
    name: `${s.firstName.charAt(0)}. ${s.lastName}`,
    avg: s.avg,
    fill: s.teamColor,
  }))

  // Prepare pie data
  const pieData = runsByPosition.map((g, i) => ({
    name: POSITION_LABELS[g.position] || g.position,
    value: g.runs,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }))

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Overview Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <Target className="h-4 w-4 text-green-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{totalRuns}</p>
            <p className="text-[10px] text-muted-foreground">Carreras Totales</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <BarChart3 className="h-4 w-4 text-blue-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{avgRunsPerGame}</p>
            <p className="text-[10px] text-muted-foreground">Carreras/Juego</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <Flame className="h-4 w-4 text-amber-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{totalHR}</p>
            <p className="text-[10px] text-muted-foreground">Jonrones Totales</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <Trophy className="h-4 w-4 text-green-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{matchesPlayed}<span className="text-sm text-muted-foreground">/{totalMatches}</span></p>
            <p className="text-[10px] text-muted-foreground">Juegos Jugados</p>
          </CardContent>
        </Card>
      </div>

      {/* No player stats message */}
      {!hasPlayerStats && (
        <Card className="rounded-2xl shadow-sm border-0 bg-white">
          <CardContent className="p-6 text-center">
            <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-semibold text-muted-foreground">Sin estadísticas de jugadores</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-[260px] mx-auto">
              Registra jugadores y registra estadísticas en los partidos para ver los líderes aquí
            </p>
          </CardContent>
        </Card>
      )}

      {/* Top Batting AVG Chart - only show with real data */}
      {avgChartData.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Target className="h-4 w-4 text-green-500" />
              Mejor Promedio de Bateo
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={avgChartData} layout="vertical" margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} domain={[0, 'auto']} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={80}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: 'none',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="avg" radius={[0, 6, 6, 0]} fill="#22c55e">
                    {avgChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill || '#22c55e'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top HR */}
      {topHR.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Flame className="h-4 w-4 text-green-500" />
              Líderes de Jonrones
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-2">
            {topHR.slice(0, 10).map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                className="flex items-center justify-between py-1.5 border-b last:border-0"
              >
                <div className="flex items-center gap-2">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    index === 0 ? 'bg-yellow-400 text-yellow-900' :
                    index === 1 ? 'bg-gray-300 text-gray-700' :
                    index === 2 ? 'bg-amber-600 text-white' :
                    'bg-gray-100 text-muted-foreground'
                  }`}>
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{player.firstName} {player.lastName}</p>
                    <div className="flex items-center gap-1">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: player.teamColor }}
                      />
                      <p className="text-xs text-muted-foreground">{player.teamName}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-100 text-green-700 font-bold text-xs">
                    {player.homeRuns} HR
                  </Badge>
                  <span className="text-xs text-muted-foreground">{player.rbi} RBI</span>
                  <span className="text-xs text-muted-foreground">{player.avg.toFixed(3).replace(/^0/, '')}</span>
                </div>
              </motion.div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Top RBI */}
      {topRBI.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Target className="h-4 w-4 text-amber-500" />
              Líderes de Impulsadas
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-2">
            {topRBI.slice(0, 5).map((player, index) => (
              <div key={player.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-[10px] font-bold">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{player.firstName} {player.lastName}</p>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: player.teamColor }} />
                      <p className="text-xs text-muted-foreground">{player.teamName}</p>
                    </div>
                  </div>
                </div>
                <Badge className="bg-amber-100 text-amber-700 font-bold text-xs">
                  {player.rbi} RBI
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Top Stolen Bases */}
      {topSB.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Zap className="h-4 w-4 text-blue-500" />
              Líderes de Bases Robadas
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-2">
            {topSB.slice(0, 5).map((player, index) => (
              <div key={player.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{player.firstName} {player.lastName}</p>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: player.teamColor }} />
                      <p className="text-xs text-muted-foreground">{player.teamName}</p>
                    </div>
                  </div>
                </div>
                <Badge className="bg-blue-100 text-blue-700 font-bold text-xs">
                  {player.stolenBases} SB
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Pitching Leaders - only show with real data */}
      {(topERA.length > 0 || topStrikeouts.length > 0 || topSaves.length > 0) && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold flex items-center gap-1.5 px-1">
            <Shield className="h-4 w-4 text-green-500" />
            Líderes de Pitcheo
          </h3>

          {/* Top ERA */}
          {topERA.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  Mejor Efectividad (ERA)
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-2">
                {topERA.slice(0, 5).map((player, index) => (
                  <div key={player.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-[10px] font-bold">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{player.firstName} {player.lastName}</p>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: player.teamColor }} />
                          <p className="text-xs text-muted-foreground">{player.teamName}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-green-100 text-green-700 font-bold text-xs">
                        {player.era.toFixed(2)} ERA
                      </Badge>
                      <span className="text-xs text-muted-foreground">{player.pitcherStrikeouts} K</span>
                      {player.saves > 0 && <span className="text-xs text-muted-foreground">{player.saves} SV</span>}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top Strikeouts */}
          {topStrikeouts.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  Líderes de Ponches
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-2">
                {topStrikeouts.slice(0, 5).map((player, index) => (
                  <div key={player.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-[10px] font-bold">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{player.firstName} {player.lastName}</p>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: player.teamColor }} />
                          <p className="text-xs text-muted-foreground">{player.teamName}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-red-100 text-red-700 font-bold text-xs">
                        {player.pitcherStrikeouts} K
                      </Badge>
                      <span className="text-xs text-muted-foreground">{player.era.toFixed(2)} ERA</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top Saves */}
          {topSaves.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  Líderes de Salvados
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-2">
                {topSaves.slice(0, 5).map((player, index) => (
                  <div key={player.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-[10px] font-bold">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{player.firstName} {player.lastName}</p>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: player.teamColor }} />
                          <p className="text-xs text-muted-foreground">{player.teamName}</p>
                        </div>
                      </div>
                    </div>
                    <Badge className="bg-purple-100 text-purple-700 font-bold text-xs">
                      {player.saves} SV
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Home vs Away - only show if there are finished games */}
      {matchesPlayed > 0 && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Home className="h-4 w-4 text-green-500" />
              Local vs Visitante
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 rounded-xl bg-green-50">
                <Home className="h-5 w-5 text-green-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-green-600">{(homeWinPct * 100).toFixed(1)}%</p>
                <p className="text-xs text-muted-foreground">Victorias Local</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-blue-50">
                <Plane className="h-5 w-5 text-blue-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-blue-600">{(awayWinPct * 100).toFixed(1)}%</p>
                <p className="text-xs text-muted-foreground">Victorias Visitante</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Runs by position pie chart - only show with real data */}
      {pieData.length > 0 && hasPlayerStats && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-green-500" />
              Carreras por Posición
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="flex items-center gap-4">
              <div className="h-[160px] w-[160px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={65}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 flex-1">
                {pieData.map((item, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-xs">{item.name}</span>
                    </div>
                    <span className="text-xs font-bold">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </motion.div>
  )
}

function EstadisticasSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="rounded-2xl shadow-sm border-0">
            <CardContent className="p-3 text-center">
              <Skeleton className="h-4 w-4 mx-auto mb-1 rounded" />
              <Skeleton className="h-6 w-10 mx-auto mb-1" />
              <Skeleton className="h-3 w-16 mx-auto" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <Skeleton className="h-5 w-40 mb-4" />
          <Skeleton className="h-[240px] w-full rounded-xl" />
        </CardContent>
      </Card>
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <Skeleton className="h-5 w-36 mb-4" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2 py-2">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-4 w-28" />
              <div className="flex-1" />
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
