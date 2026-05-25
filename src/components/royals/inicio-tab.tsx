'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchTeamDetail, fetchMatches, fetchLeague, type MatchData, type TeamDetail } from '@/lib/api'
import { ROYALS_TEAM_ID, ROYALS_COLOR, ROYALS_LOGO, ROYALS_LEAGUE_ID } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Image from 'next/image'
import { Trophy, Calendar, Users, TrendingUp, ChevronRight, MapPin, Crown } from 'lucide-react'

export default function InicioTab() {
  const { data: team, isLoading: teamLoading } = useQuery({
    queryKey: ['team', ROYALS_TEAM_ID],
    queryFn: () => fetchTeamDetail(ROYALS_TEAM_ID),
  })

  const { data: matches } = useQuery({
    queryKey: ['matches'],
    queryFn: () => fetchMatches(),
  })

  const { data: league } = useQuery({
    queryKey: ['league', ROYALS_LEAGUE_ID],
    queryFn: () => fetchLeague(ROYALS_LEAGUE_ID),
  })

  if (teamLoading) return <InicioSkeleton />
  if (!team) return <div className="p-4 text-center text-muted-foreground">Error al cargar datos del equipo</div>

  // Find Royals position in standings
  const royalsStanding = league?.standings.find(s => s.id === ROYALS_TEAM_ID)
  const royalsPosition = league?.standings.findIndex(s => s.id === ROYALS_TEAM_ID) ?? -1

  // Filter Royals games
  const royalsGames = (matches || []).filter(
    (m: MatchData) => m.homeTeam.id === ROYALS_TEAM_ID || m.awayTeam.id === ROYALS_TEAM_ID
  )
  const finishedGames = royalsGames.filter(m => m.status === 'FINISHED')
  const nextGames = royalsGames
    .filter(m => m.status === 'SCHEDULED')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3)

  // Calculate win streak from recent results
  const recentResults = team.recentResults.slice(0, 5)
  let streak = ''
  let streakCount = 0
  for (const r of recentResults) {
    const isHome = r.isHome
    const royalsScore = isHome ? r.homeScore : r.awayScore
    const oppScore = isHome ? r.awayScore : r.homeScore
    const result = royalsScore > oppScore ? 'G' : royalsScore < oppScore ? 'P' : 'E'
    if (!streak || streak[0] === result) {
      streak = result + (streakCount > 0 ? streak.slice(1) : '')
      streakCount++
    } else break
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl" style={{ backgroundColor: ROYALS_COLOR }}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent" />
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-8 translate-x-8" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-6 -translate-x-6" />
        
        <div className="relative p-5 flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl overflow-hidden ring-3 ring-white/30 bg-white shadow-lg flex items-center justify-center">
            <Image
              src={ROYALS_LOGO}
              alt="Royals del Cerro"
              width={72}
              height={72}
              className="w-[72px] h-[72px] rounded-xl object-cover"
            />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Crown className="h-4 w-4 text-yellow-400" />
              <span className="text-[10px] font-semibold text-yellow-300 uppercase tracking-wider">Royals del Cerro</span>
            </div>
            <h2 className="text-xl font-black text-white leading-tight">ROYALS</h2>
            <p className="text-xs text-blue-200 mt-0.5 flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              Estrellas de la Capital 2026
            </p>
          </div>
        </div>
      </div>

      {/* Record Card */}
      <div className="grid grid-cols-4 gap-2">
        <RecordCard label="JJ" value={team.stats.played} />
        <RecordCard label="G" value={team.stats.won} color="text-green-600" />
        <RecordCard label="P" value={team.stats.lost} color="text-red-500" />
        <RecordCard label="PCT" value={team.stats.pct.toFixed(3).replace(/^0/, '')} color="" />
      </div>

      {/* Position in League */}
      {royalsStanding && (
        <Card className="rounded-2xl shadow-sm border-0 overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Trophy className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
                Posición en la Liga
              </h3>
              <Badge className="text-[10px] font-bold" style={{ backgroundColor: ROYALS_COLOR, color: 'white' }}>
                {royalsPosition + 1}° lugar
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-2 bg-slate-50 rounded-xl">
                <p className="text-lg font-bold" style={{ color: ROYALS_COLOR }}>{team.stats.runsFor}</p>
                <p className="text-[10px] text-muted-foreground">CA</p>
              </div>
              <div className="text-center p-2 bg-slate-50 rounded-xl">
                <p className="text-lg font-bold text-red-500">{team.stats.runsAgainst}</p>
                <p className="text-[10px] text-muted-foreground">CC</p>
              </div>
              <div className="text-center p-2 bg-slate-50 rounded-xl">
                <p className={`text-lg font-bold ${team.stats.runDiff > 0 ? 'text-green-600' : team.stats.runDiff < 0 ? 'text-red-500' : ''}`}>
                  {team.stats.runDiff > 0 ? '+' : ''}{team.stats.runDiff}
                </p>
                <p className="text-[10px] text-muted-foreground">DC</p>
              </div>
            </div>
            {royalsStanding.classification && (
              <div className="mt-3 pt-3 border-t">
                <Badge variant="outline" className={`text-xs font-semibold ${
                  royalsStanding.classification === 'clasifica' 
                    ? 'border-green-500 text-green-600 bg-green-50' 
                    : 'border-amber-500 text-amber-600 bg-amber-50'
                }`}>
                  {royalsStanding.classification === 'clasifica' ? '✓ Clasifica' : '⚡ Comodín'}
                </Badge>
                <span className="text-[10px] text-muted-foreground ml-2">
                  {royalsStanding.streak} • Ú10: {royalsStanding.last10}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Next Games */}
      {nextGames.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0 overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold flex items-center gap-1.5">
                <Calendar className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
                Próximos Juegos
              </h3>
            </div>
            <div className="space-y-2">
              {nextGames.map((game) => {
                const isHome = game.homeTeam.id === ROYALS_TEAM_ID
                const opponent = isHome ? game.awayTeam : game.homeTeam
                return (
                  <div key={game.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-2.5">
                      {opponent.logo ? (
                        <Image src={opponent.logo} alt={opponent.name} width={28} height={28} className="w-7 h-7 rounded-full object-cover" />
                      ) : (
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold" style={{ backgroundColor: opponent.color }}>
                          {opponent.nickname.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium">vs {opponent.nickname}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {isHome ? '🏠 Local' : '✈️ Visitante'} • {format(new Date(game.date), "d MMM, HH:mm", { locale: es })}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Results */}
      {recentResults.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0 overflow-hidden">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold flex items-center gap-1.5 mb-3">
              <TrendingUp className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
              Resultados Recientes
            </h3>
            <div className="space-y-2">
              {recentResults.map((result, index) => {
                const royalsScore = result.isHome ? result.homeScore : result.awayScore
                const oppScore = result.isHome ? result.awayScore : result.homeScore
                const won = royalsScore > oppScore
                const tied = royalsScore === oppScore
                return (
                  <div key={index} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        won ? 'bg-green-100 text-green-700' : tied ? 'bg-gray-100 text-gray-600' : 'bg-red-100 text-red-700'
                      }`}>
                        {won ? 'G' : tied ? 'E' : 'P'}
                      </div>
                      <div>
                        <p className="text-sm font-medium">vs {result.opponentNickname}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {result.isHome ? '🏠' : '✈️'} {format(new Date(result.date), "d MMM", { locale: es })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${won ? 'text-green-600' : tied ? 'text-gray-500' : 'text-red-500'}`}>
                        {royalsScore} - {oppScore}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <Card className="rounded-2xl shadow-sm border-0 overflow-hidden">
        <CardContent className="p-4">
          <h3 className="text-sm font-bold flex items-center gap-1.5 mb-3">
            <Users className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
            Resumen del Equipo
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <MiniStat label="Jugadores" value={String(team.players.length)} />
            <MiniStat label="Jonrones" value={String(team.stats.homeRuns)} />
            <MiniStat label="Impulsadas" value={String(team.stats.rbi)} />
            <MiniStat label="ERA" value={team.stats.era > 0 ? team.stats.era.toFixed(2) : '-'} />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function RecordCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <Card className="rounded-xl shadow-sm border-0">
      <CardContent className="p-2.5 text-center">
        <p className={`text-lg font-bold ${color || ''}`}>{value}</p>
        <p className="text-[10px] text-muted-foreground font-medium">{label}</p>
      </CardContent>
    </Card>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 bg-slate-50 rounded-xl text-center">
      <p className="text-base font-bold" style={{ color: ROYALS_COLOR }}>{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  )
}

function InicioSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <Skeleton className="h-28 rounded-2xl" />
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-32 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl" />
    </div>
  )
}
