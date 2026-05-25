'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchTeamDetail, type PlayerData } from '@/lib/api'
import { ROYALS_TEAM_ID, ROYALS_COLOR } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { BarChart3, Flame, Target, Zap, Shield, TrendingUp } from 'lucide-react'
import { motion } from 'framer-motion'
import Image from 'next/image'

export default function EstadisticasTab() {
  const { data: team, isLoading, error } = useQuery({
    queryKey: ['team', ROYALS_TEAM_ID],
    queryFn: () => fetchTeamDetail(ROYALS_TEAM_ID),
  })

  if (isLoading) return <EstadisticasSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar estadísticas</div>
  if (!team) return null

  const players = team.players as PlayerData[]
  const batters = players.filter(p => !p.isPitcher && p.hasStats)
  const pitchers = players.filter(p => p.isPitcher && p.hasStats)

  // Sort batters
  const topAVG = [...batters].sort((a, b) => b.avg - a.avg).filter(p => p.atBats > 0)
  const topHR = [...batters].sort((a, b) => b.homeRuns - a.homeRuns).filter(p => p.homeRuns > 0)
  const topRBI = [...batters].sort((a, b) => b.rbi - a.rbi).filter(p => p.rbi > 0)
  const topSB = [...batters].sort((a, b) => b.stolenBases - a.stolenBases).filter(p => p.stolenBases > 0)
  const topH = [...batters].sort((a, b) => b.hits - a.hits).filter(p => p.hits > 0)

  // Sort pitchers
  const topERA = [...pitchers].sort((a, b) => a.era - b.era).filter(p => p.era > 0 && p.inningsPitched > 0)
  const topK = [...pitchers].sort((a, b) => b.pitcherStrikeouts - a.pitcherStrikeouts).filter(p => p.pitcherStrikeouts > 0)
  const topSV = [...pitchers].sort((a, b) => b.saves - a.saves).filter(p => p.saves > 0)

  const hasBatterStats = batters.length > 0
  const hasPitcherStats = pitchers.length > 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Team Stats Overview */}
      <div className="grid grid-cols-2 gap-2">
        <Card className="rounded-xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <TrendingUp className="h-4 w-4 mx-auto mb-1" style={{ color: ROYALS_COLOR }} />
            <p className="text-lg font-bold" style={{ color: ROYALS_COLOR }}>{team.stats.battingAvg > 0 ? team.stats.battingAvg.toFixed(3).replace(/^0/, '') : '-'}</p>
            <p className="text-[10px] text-muted-foreground">AVG Equipo</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <Shield className="h-4 w-4 mx-auto mb-1" style={{ color: ROYALS_COLOR }} />
            <p className="text-lg font-bold" style={{ color: ROYALS_COLOR }}>{team.stats.era > 0 ? team.stats.era.toFixed(2) : '-'}</p>
            <p className="text-[10px] text-muted-foreground">ERA Equipo</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <Flame className="h-4 w-4 mx-auto mb-1 text-orange-500" />
            <p className="text-lg font-bold" style={{ color: ROYALS_COLOR }}>{team.stats.homeRuns}</p>
            <p className="text-[10px] text-muted-foreground">Jonrones</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl shadow-sm border-0">
          <CardContent className="p-3 text-center">
            <Target className="h-4 w-4 mx-auto mb-1 text-red-500" />
            <p className="text-lg font-bold" style={{ color: ROYALS_COLOR }}>{team.stats.strikeouts}</p>
            <p className="text-[10px] text-muted-foreground">Ponches</p>
          </CardContent>
        </Card>
      </div>

      {/* No stats message */}
      {!hasBatterStats && !hasPitcherStats && (
        <Card className="rounded-2xl shadow-sm border-0 bg-white">
          <CardContent className="p-6 text-center">
            <BarChart3 className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-semibold text-muted-foreground">Sin estadísticas registradas</p>
            <p className="text-xs text-muted-foreground mt-1">
              Las estadísticas aparecerán cuando se registren en los partidos
            </p>
          </CardContent>
        </Card>
      )}

      {/* BATTING LEADERS */}
      {hasBatterStats && (
        <>
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-1 flex items-center gap-1.5">
            🏏 Líderes de Bateo
          </h3>

          {/* Top AVG */}
          {topAVG.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
                  Mejor Promedio
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-1.5">
                {topAVG.slice(0, 5).map((player, index) => (
                  <PlayerStatRow
                    key={player.id}
                    player={player}
                    index={index}
                    value={`${player.avg.toFixed(3).replace(/^0/, '')}`}
                    subtext={`${player.hits}H ${player.homeRuns}HR ${player.rbi}RBI`}
                    badgeColor={ROYALS_COLOR}
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top HR */}
          {topHR.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Flame className="h-4 w-4 text-orange-500" />
                  Jonrones
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-1.5">
                {topHR.slice(0, 5).map((player, index) => (
                  <PlayerStatRow
                    key={player.id}
                    player={player}
                    index={index}
                    value={`${player.homeRuns}`}
                    subtext={`${player.rbi} RBI • ${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                    badgeColor="orange"
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top RBI */}
          {topRBI.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Target className="h-4 w-4 text-red-500" />
                  Carreras Impulsadas
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-1.5">
                {topRBI.slice(0, 5).map((player, index) => (
                  <PlayerStatRow
                    key={player.id}
                    player={player}
                    index={index}
                    value={`${player.rbi}`}
                    subtext={`${player.homeRuns} HR • ${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                    badgeColor="red"
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top Hits */}
          {topH.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
                  Líder de Hits
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-1.5">
                {topH.slice(0, 3).map((player, index) => (
                  <PlayerStatRow
                    key={player.id}
                    player={player}
                    index={index}
                    value={`${player.hits}`}
                    subtext={`${player.avg.toFixed(3).replace(/^0/, '')} AVG • ${player.doubles} 2B • ${player.triples} 3B`}
                    badgeColor={ROYALS_COLOR}
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top SB */}
          {topSB.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Zap className="h-4 w-4 text-blue-500" />
                  Bases Robadas
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-1.5">
                {topSB.slice(0, 5).map((player, index) => (
                  <PlayerStatRow
                    key={player.id}
                    player={player}
                    index={index}
                    value={`${player.stolenBases}`}
                    subtext={`${player.avg.toFixed(3).replace(/^0/, '')} AVG`}
                    badgeColor="blue"
                  />
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* PITCHING LEADERS */}
      {hasPitcherStats && (
        <>
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-1 flex items-center gap-1.5 mt-2">
            ⚾ Líderes de Pitcheo
          </h3>

          {/* Top ERA */}
          {topERA.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Shield className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
                  Mejor Efectividad
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-1.5">
                {topERA.slice(0, 5).map((player, index) => (
                  <PlayerStatRow
                    key={player.id}
                    player={player}
                    index={index}
                    value={`${player.era.toFixed(2)}`}
                    subtext={`${player.inningsPitched} IP • ${player.pitcherStrikeouts} K`}
                    badgeColor="green"
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top K */}
          {topK.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Zap className="h-4 w-4 text-red-500" />
                  Líder de Ponches
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-1.5">
                {topK.slice(0, 5).map((player, index) => (
                  <PlayerStatRow
                    key={player.id}
                    player={player}
                    index={index}
                    value={`${player.pitcherStrikeouts}`}
                    subtext={`${player.era.toFixed(2)} ERA • ${player.inningsPitched} IP`}
                    badgeColor="red"
                  />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Top SV */}
          {topSV.length > 0 && (
            <Card className="rounded-2xl shadow-sm border-0">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Shield className="h-4 w-4 text-purple-500" />
                  Juegos Salvados
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-1.5">
                {topSV.slice(0, 5).map((player, index) => (
                  <PlayerStatRow
                    key={player.id}
                    player={player}
                    index={index}
                    value={`${player.saves}`}
                    subtext={`${player.era.toFixed(2)} ERA`}
                    badgeColor="purple"
                  />
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </motion.div>
  )
}

function PlayerStatRow({ player, index, value, subtext, badgeColor }: {
  player: PlayerData
  index: number
  value: string
  subtext: string
  badgeColor: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.03 }}
      className="flex items-center justify-between py-2 border-b last:border-0"
    >
      <div className="flex items-center gap-2.5">
        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
          index === 0 ? 'bg-yellow-400 text-yellow-900' :
          index === 1 ? 'bg-gray-300 text-gray-700' :
          index === 2 ? 'bg-amber-600 text-white' :
          'bg-gray-100 text-muted-foreground'
        }`}>
          {index + 1}
        </span>
        {player.photo ? (
          <Image src={player.photo} alt={player.firstName} width={24} height={24} className="w-6 h-6 rounded-full object-cover" />
        ) : (
          <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[8px] font-bold" style={{ backgroundColor: ROYALS_COLOR }}>
            {player.firstName.charAt(0)}
          </div>
        )}
        <div>
          <p className="text-sm font-medium">{player.firstName} {player.lastName}</p>
          <p className="text-[10px] text-muted-foreground">{subtext}</p>
        </div>
      </div>
      <Badge className="font-bold text-xs" style={{
        backgroundColor: badgeColor === 'orange' ? '#FFF7ED' : badgeColor === 'red' ? '#FEF2F2' : badgeColor === 'blue' ? '#EFF6FF' : badgeColor === 'green' ? '#F0FDF4' : badgeColor === 'purple' ? '#FAF5FF' : `${badgeColor}15`,
        color: badgeColor === 'orange' ? '#C2410C' : badgeColor === 'red' ? '#DC2626' : badgeColor === 'blue' ? '#2563EB' : badgeColor === 'green' ? '#16A34A' : badgeColor === 'purple' ? '#9333EA' : badgeColor,
        border: 'none',
      }}>
        {value}
      </Badge>
    </motion.div>
  )
}

function EstadisticasSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <div className="grid grid-cols-2 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="rounded-xl shadow-sm border-0">
            <CardContent className="p-3 text-center">
              <Skeleton className="h-4 w-4 mx-auto mb-1 rounded" />
              <Skeleton className="h-6 w-10 mx-auto mb-1" />
              <Skeleton className="h-3 w-14 mx-auto" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <Skeleton className="h-5 w-36 mb-4" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-2 py-2">
              <Skeleton className="h-6 w-6 rounded-full" />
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
