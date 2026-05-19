'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchStats } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { BarChart3, Target, Handshake, AlertTriangle, Square, Trophy } from 'lucide-react'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'

const CHART_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444']

export default function EstadisticasTab() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
  })

  if (isLoading) return <EstadisticasSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar estadísticas</div>
  if (!data) return null

  const { totalGoals, avgGoalsPerMatch, matchesPlayed, totalMatches, topScorers, topAssists, yellowCards, redCards, goalsByPosition } = data

  // Prepare chart data
  const scorerChartData = topScorers.slice(0, 8).map(s => ({
    name: `${s.firstName.charAt(0)}. ${s.lastName}`,
    goles: s.goals,
    fill: s.teamColor,
  }))

  const pieData = goalsByPosition.map((g, i) => ({
    name: g.position,
    value: g.goals,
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
      <div className="grid grid-cols-3 gap-3">
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <Target className="h-4 w-4 text-green-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{totalGoals}</p>
            <p className="text-[10px] text-muted-foreground">Goles Totales</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <BarChart3 className="h-4 w-4 text-blue-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{avgGoalsPerMatch}</p>
            <p className="text-[10px] text-muted-foreground">Goles/Partido</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <Trophy className="h-4 w-4 text-amber-500 mx-auto mb-1" />
            <p className="text-xl font-bold">{matchesPlayed}</p>
            <p className="text-[10px] text-muted-foreground">Partidos/{totalMatches}</p>
          </CardContent>
        </Card>
      </div>

      {/* Top Scorers Chart */}
      <Card className="rounded-2xl shadow-sm border-0">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Target className="h-4 w-4 text-green-500" />
            Máximos Goleadores
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scorerChartData} layout="vertical" margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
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
                <Bar dataKey="goles" radius={[0, 6, 6, 0]} fill="#22c55e">
                  {scorerChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill || '#22c55e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Top Assists */}
      <Card className="rounded-2xl shadow-sm border-0">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Handshake className="h-4 w-4 text-blue-500" />
            Máximos Asistentes
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-2">
          {topAssists.slice(0, 5).map((player, index) => (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center justify-between py-1.5 border-b last:border-0"
            >
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-[10px] font-bold">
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
              <Badge className="bg-blue-100 text-blue-700 font-bold text-xs">
                {player.assists} asist.
              </Badge>
            </motion.div>
          ))}
        </CardContent>
      </Card>

      {/* Cards breakdown */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4 text-center">
            <AlertTriangle className="h-5 w-5 text-yellow-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-yellow-600">{yellowCards}</p>
            <p className="text-xs text-muted-foreground">Tarjetas Amarillas</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4 text-center">
            <Square className="h-5 w-5 text-red-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-red-600">{redCards}</p>
            <p className="text-xs text-muted-foreground">Tarjetas Rojas</p>
          </CardContent>
        </Card>
      </div>

      {/* Goals by position pie chart */}
      <Card className="rounded-2xl shadow-sm border-0">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-green-500" />
            Goles por Posición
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
    </motion.div>
  )
}

function EstadisticasSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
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
