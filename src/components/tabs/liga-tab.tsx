'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchLeague } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Trophy, TrendingUp, TrendingDown } from 'lucide-react'
import { motion } from 'framer-motion'

const POSITION_LABELS: Record<string, string> = {
  GK: 'Portero',
  DEF: 'Defensa',
  MID: 'Mediocampista',
  FWD: 'Delantero',
}

export default function LigaTab() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['league'],
    queryFn: fetchLeague,
  })

  if (isLoading) return <LigaSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar datos de la liga</div>
  if (!data) return null

  const { standings, topScorers } = data

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Standings Table */}
      <Card className="rounded-2xl shadow-sm border-0 bg-white">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Trophy className="h-4 w-4 text-green-500" />
            Tabla de Posiciones
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ScrollArea className="w-full">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground border-b">
                  <th className="text-center py-2 px-1 w-7">#</th>
                  <th className="text-left py-2 px-1">Equipo</th>
                  <th className="text-center py-2 px-1 w-7">PJ</th>
                  <th className="text-center py-2 px-1 w-7">PG</th>
                  <th className="text-center py-2 px-1 w-7">PE</th>
                  <th className="text-center py-2 px-1 w-7">PP</th>
                  <th className="text-center py-2 px-1 w-7">GF</th>
                  <th className="text-center py-2 px-1 w-7">GC</th>
                  <th className="text-center py-2 px-1 w-7">DG</th>
                  <th className="text-center py-2 px-1 w-9 font-bold">PTS</th>
                </tr>
              </thead>
              <tbody>
                {standings.map((team, index) => {
                  const pos = index + 1
                  const isTop4 = pos <= 4
                  const isBottom2 = pos > standings.length - 2

                  return (
                    <tr
                      key={team.id}
                      className={`border-b last:border-0 ${
                        isTop4
                          ? 'bg-green-50/60'
                          : isBottom2
                          ? 'bg-red-50/40'
                          : ''
                      }`}
                    >
                      <td className="text-center py-2 px-1">
                        <span
                          className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                            isTop4
                              ? 'bg-green-500 text-white'
                              : isBottom2
                              ? 'bg-red-500 text-white'
                              : 'bg-gray-100 text-muted-foreground'
                          }`}
                        >
                          {pos}
                        </span>
                      </td>
                      <td className="text-left py-2 px-1">
                        <div className="flex items-center gap-1.5">
                          <div
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: team.color }}
                          />
                          <span className="font-medium truncate text-[11px]">{team.name}</span>
                        </div>
                      </td>
                      <td className="text-center py-2 px-1">{team.played}</td>
                      <td className="text-center py-2 px-1 text-green-600 font-medium">{team.won}</td>
                      <td className="text-center py-2 px-1">{team.drawn}</td>
                      <td className="text-center py-2 px-1 text-red-500">{team.lost}</td>
                      <td className="text-center py-2 px-1">{team.goalsFor}</td>
                      <td className="text-center py-2 px-1">{team.goalsAgainst}</td>
                      <td className={`text-center py-2 px-1 font-medium ${team.goalDiff > 0 ? 'text-green-600' : team.goalDiff < 0 ? 'text-red-500' : ''}`}>
                        {team.goalDiff > 0 ? '+' : ''}{team.goalDiff}
                      </td>
                      <td className="text-center py-2 px-1 font-bold text-sm">{team.points}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </ScrollArea>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-2 px-1 pt-2 border-t">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              Clasificación
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              Descenso
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top Scorers */}
      <Card className="rounded-2xl shadow-sm border-0 bg-white">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-green-500" />
            Goleadores
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-2">
          {topScorers.slice(0, 5).map((scorer, index) => (
            <motion.div
              key={scorer.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center justify-between py-2 border-b last:border-0"
            >
              <div className="flex items-center gap-3">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  index === 0 ? 'bg-yellow-400 text-yellow-900' :
                  index === 1 ? 'bg-gray-300 text-gray-700' :
                  index === 2 ? 'bg-amber-600 text-white' :
                  'bg-gray-100 text-muted-foreground'
                }`}>
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium">{scorer.firstName} {scorer.lastName}</p>
                  <div className="flex items-center gap-1.5">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: scorer.teamColor }}
                    />
                    <p className="text-xs text-muted-foreground">{scorer.teamName}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="bg-green-100 text-green-700 font-bold text-xs">
                  {scorer.goals} ⚽
                </Badge>
                <span className="text-xs text-muted-foreground">{scorer.assists} asist.</span>
              </div>
            </motion.div>
          ))}
        </CardContent>
      </Card>
    </motion.div>
  )
}

function LigaSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <Skeleton className="h-5 w-40 mb-4" />
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2 py-2">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-4 w-28" />
              <div className="flex-1" />
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-4 w-6" />
            </div>
          ))}
        </CardContent>
      </Card>
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <Skeleton className="h-5 w-32 mb-4" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2 py-2">
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-4 w-32" />
              <div className="flex-1" />
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
