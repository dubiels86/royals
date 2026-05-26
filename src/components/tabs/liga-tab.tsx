'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchLeague } from '@/lib/api'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Trophy, TrendingUp, Users } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'

export default function LigaTab() {
  const { selectedGroup, setSelectedGroup } = useAppStore()
  const [activeGroupIndex, setActiveGroupIndex] = useState(0)

  const { data, isLoading, error } = useQuery({
    queryKey: ['league', selectedGroup],
    queryFn: () => fetchLeague(selectedGroup || undefined),
  })

  if (isLoading) return <LigaSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar datos de la liga</div>
  if (!data) return null

  const { groups, standings, topHR, topRBI } = data

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Group Selector */}
      {groups && groups.length > 1 && (
        <div className="flex gap-2">
          {groups.map((group, index) => {
            const isActive = selectedGroup === group.id || (!selectedGroup && index === 0)
            const groupName = group.name.includes('Grupo A') ? 'Grupo A' :
                              group.name.includes('Grupo B') ? 'Grupo B' :
                              group.name.split(' - ').pop() || group.name

            return (
              <button
                key={group.id}
                onClick={() => {
                  setSelectedGroup(group.id)
                  setActiveGroupIndex(index)
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-green-500 text-white shadow-sm'
                    : 'bg-white text-muted-foreground hover:bg-gray-50 border'
                }`}
              >
                {groupName}
              </button>
            )
          })}
        </div>
      )}

      {/* Standings Table */}
      <Card className="rounded-2xl shadow-sm border-0 bg-white">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <span>⚾</span>
            Tabla de Posiciones
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-3">
          <ScrollArea className="w-full">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground border-b">
                  <th className="text-center py-2 px-0.5 w-6">#</th>
                  <th className="text-left py-2 px-1">Equipo</th>
                  <th className="text-center py-2 px-0.5 w-6">J</th>
                  <th className="text-center py-2 px-0.5 w-6">G</th>
                  <th className="text-center py-2 px-0.5 w-6">P</th>
                  <th className="text-center py-2 px-0.5 w-8">PCT</th>
                  <th className="text-center py-2 px-0.5 w-6">CA</th>
                  <th className="text-center py-2 px-0.5 w-6">CP</th>
                  <th className="text-center py-2 px-0.5 w-6">DC</th>
                  <th className="text-center py-2 px-0.5 w-8">GB</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {standings.map((team, index) => {
                    const pos = index + 1
                    const isClasifica = team.classification === 'clasifica'
                    const isComodin = team.classification === 'comodin'

                    return (
                      <motion.tr
                        key={team.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ delay: index * 0.02 }}
                        className={`border-b last:border-0 ${
                          isClasifica
                            ? 'bg-green-50/60'
                            : isComodin
                            ? 'bg-amber-50/40'
                            : ''
                        }`}
                      >
                        <td className="text-center py-2 px-0.5">
                          <span
                            className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                              isClasifica
                                ? 'bg-green-500 text-white'
                                : isComodin
                                ? 'bg-amber-500 text-white'
                                : 'bg-gray-100 text-muted-foreground'
                            }`}
                          >
                            {pos}
                          </span>
                        </td>
                        <td className="text-left py-2 px-1">
                          <div className="flex items-center gap-1.5">
                            {team.logo ? (
                              <Image
                                src={team.logo}
                                alt={team.name}
                                width={16}
                                height={16}
                                className="w-4 h-4 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <div
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: team.color }}
                              />
                            )}
                            <span className="font-medium truncate text-[11px]">{team.name}</span>
                          </div>
                        </td>
                        <td className="text-center py-2 px-0.5">{team.played}</td>
                        <td className="text-center py-2 px-0.5 text-green-600 font-medium">{team.won}</td>
                        <td className="text-center py-2 px-0.5 text-red-500">{team.lost}</td>
                        <td className="text-center py-2 px-0.5 font-medium">{team.pct.toFixed(3).replace(/^0/, '')}</td>
                        <td className="text-center py-2 px-0.5">{team.runsFor}</td>
                        <td className="text-center py-2 px-0.5">{team.runsAgainst}</td>
                        <td className={`text-center py-2 px-0.5 font-medium ${team.runDiff > 0 ? 'text-green-600' : team.runDiff < 0 ? 'text-red-500' : ''}`}>
                          {team.runDiff > 0 ? '+' : ''}{team.runDiff}
                        </td>
                        <td className="text-center py-2 px-0.5 text-muted-foreground">
                          {team.gamesBehind === 0 ? '-' : team.gamesBehind}
                        </td>
                      </motion.tr>
                    )
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </ScrollArea>

          {/* Legend */}
          <div className="flex items-center gap-4 mt-2 px-1 pt-2 border-t">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              Clasifica (1ro-2do)
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              Comodín (3ro-6to)
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top HR Leaders - only show if there are players with real stats */}
      {topHR.length > 0 ? (
        <Card className="rounded-2xl shadow-sm border-0 bg-white">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Líderes de Jonrones
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-2">
            {topHR.slice(0, 5).map((hitter, index) => (
              <motion.div
                key={hitter.id}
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
                    <p className="text-sm font-medium">{hitter.firstName} {hitter.lastName}</p>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: hitter.teamColor }}
                      />
                      <p className="text-xs text-muted-foreground">{hitter.teamName}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-green-100 text-green-700 font-bold text-xs">
                    {hitter.homeRuns} HR
                  </Badge>
                  <span className="text-xs text-muted-foreground">{hitter.rbi} RBI</span>
                </div>
              </motion.div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-2xl shadow-sm border-0 bg-white">
          <CardContent className="p-6 text-center">
            <Users className="h-10 w-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-muted-foreground">Sin estadísticas de jugadores</p>
            <p className="text-xs text-muted-foreground mt-1">Las estadísticas aparecerán cuando se registren jugadores y partidos</p>
          </CardContent>
        </Card>
      )}

      {/* Top RBI Leaders - only show if there are players with real stats */}
      {topRBI.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0 bg-white">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              Líderes de Impulsadas
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-2">
            {topRBI.slice(0, 5).map((hitter, index) => (
              <motion.div
                key={hitter.id}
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
                    <p className="text-sm font-medium">{hitter.firstName} {hitter.lastName}</p>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: hitter.teamColor }}
                      />
                      <p className="text-xs text-muted-foreground">{hitter.teamName}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-amber-100 text-amber-700 font-bold text-xs">
                    {hitter.rbi} RBI
                  </Badge>
                  <span className="text-xs text-muted-foreground">{hitter.homeRuns} HR</span>
                </div>
              </motion.div>
            ))}
          </CardContent>
        </Card>
      )}
    </motion.div>
  )
}

function LigaSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <div className="flex gap-2">
        <Skeleton className="h-9 flex-1 rounded-xl" />
        <Skeleton className="h-9 flex-1 rounded-xl" />
      </div>
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <Skeleton className="h-5 w-40 mb-4" />
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2 py-2">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-4 w-28" />
              <div className="flex-1" />
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-4 w-6" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
