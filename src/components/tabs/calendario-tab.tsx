'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchMatches, type MatchData } from '@/lib/api'
import { useAppStore } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Calendar, Clock, Zap, FileText, CheckCircle2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Image from 'next/image'
import MatchStatsDialog from '@/components/match-stats-dialog'

export default function CalendarioTab() {
  const { selectedRound, setSelectedRound } = useAppStore()

  const { data: matches, isLoading, error } = useQuery({
    queryKey: ['matches'],
    queryFn: () => fetchMatches(),
  })

  if (isLoading) return <CalendarioSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar calendario</div>
  if (!matches) return null

  // Get unique rounds
  const rounds = [...new Set(matches.map(m => m.round))].sort((a, b) => a - b)
  const activeRound = selectedRound || rounds[0]

  const filteredMatches = matches.filter(m => m.round === activeRound)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Round Selector */}
      <div className="relative">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-2 px-1 pb-2">
            {rounds.map(round => (
              <button
                key={round}
                onClick={() => setSelectedRound(round === selectedRound ? null : round)}
                className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium transition-all shrink-0 ${
                  round === activeRound
                    ? 'bg-green-500 text-white shadow-sm'
                    : 'bg-white text-muted-foreground hover:bg-gray-50 border'
                }`}
              >
                J{round}
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Round Header */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-green-500" />
          Jornada {activeRound}
        </h3>
        <span className="text-xs text-muted-foreground">
          {filteredMatches.filter(m => m.status === 'FINISHED').length}/{filteredMatches.length} jugados
        </span>
      </div>

      {/* Match Cards */}
      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {filteredMatches.map((match, index) => (
            <MatchCard key={match.id} match={match} index={index} />
          ))}
        </AnimatePresence>
      </div>

      {filteredMatches.length === 0 && (
        <div className="text-center py-8 text-muted-foreground text-sm">
          No hay partidos para esta jornada
        </div>
      )}
    </motion.div>
  )
}

function TeamLogo({ logo, name, color, nickname }: { logo: string | null; name: string; color: string; nickname: string }) {
  if (logo) {
    return (
      <Image
        src={logo}
        alt={name}
        width={20}
        height={20}
        className="w-5 h-5 rounded-full object-cover shrink-0"
      />
    )
  }
  return (
    <div
      className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-white text-[8px] font-bold"
      style={{ backgroundColor: color }}
    >
      {nickname.charAt(0)}
    </div>
  )
}

function MatchCard({ match, index }: { match: MatchData; index: number }) {
  const [statsOpen, setStatsOpen] = useState(false)
  const isFinished = match.status === 'FINISHED'
  const isLive = match.status === 'LIVE'
  const canRegisterStats = isFinished || isLive

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ delay: index * 0.03 }}
      >
        <Card className={`rounded-2xl shadow-sm border-0 overflow-hidden ${
          isLive ? 'ring-2 ring-green-400 ring-offset-1' : ''
        }`}>
          <CardContent className="p-3">
            {/* Status badge + Stats button */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {isLive ? (
                  <Badge className="bg-green-500 text-white text-[10px] px-2 py-0.5">
                    <Zap className="h-3 w-3 mr-0.5" />
                    EN VIVO
                  </Badge>
                ) : isFinished ? (
                  <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                    Finalizado
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] px-2 py-0.5 text-muted-foreground">
                    <Clock className="h-3 w-3 mr-0.5" />
                    Programado
                  </Badge>
                )}
                <span className="text-[10px] text-muted-foreground">
                  {format(new Date(match.date), "d MMM, HH:mm", { locale: es })}
                </span>
              </div>

              {/* Register Stats Button */}
              {canRegisterStats && (
                <button
                  onClick={() => setStatsOpen(true)}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium bg-green-50 text-green-700 hover:bg-green-100 transition-colors"
                  title="Registrar estadísticas"
                >
                  <FileText className="h-3 w-3" />
                  <span className="hidden sm:inline">Estadísticas</span>
                </button>
              )}
            </div>

            {/* Match content */}
            {(isFinished || isLive) ? (
              <div className="space-y-0">
                {/* Box Score Table */}
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[10px] text-muted-foreground">
                      <th className="text-left font-medium pb-1 w-auto">&nbsp;</th>
                      <th className="text-center font-medium pb-1 w-8">R</th>
                      <th className="text-center font-medium pb-1 w-8">H</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t">
                      <td className="py-1.5 pr-3">
                        <div className="flex items-center gap-1.5">
                          <TeamLogo
                            logo={match.homeTeam.logo}
                            name={match.homeTeam.name}
                            color={match.homeTeam.color}
                            nickname={match.homeTeam.nickname}
                          />
                          <span className="font-medium text-left truncate">{match.homeTeam.nickname}</span>
                        </div>
                      </td>
                      <td className={`text-center font-bold py-1.5 ${isLive ? 'text-green-600' : ''}`}>{match.homeScore}</td>
                      <td className="text-center font-bold py-1.5 text-muted-foreground">{match.homeHits}</td>
                    </tr>
                    <tr className="border-t">
                      <td className="py-1.5 pr-3">
                        <div className="flex items-center gap-1.5">
                          <TeamLogo
                            logo={match.awayTeam.logo}
                            name={match.awayTeam.name}
                            color={match.awayTeam.color}
                            nickname={match.awayTeam.nickname}
                          />
                          <span className="font-medium text-left truncate">{match.awayTeam.nickname}</span>
                        </div>
                      </td>
                      <td className={`text-center font-bold py-1.5 ${isLive ? 'text-green-600' : ''}`}>{match.awayScore}</td>
                      <td className="text-center font-bold py-1.5 text-muted-foreground">{match.awayHits}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex items-center">
                {/* Home team */}
                <div className="flex-1 flex items-center gap-2 justify-end">
                  <span className="text-sm font-medium text-right truncate">{match.homeTeam.nickname}</span>
                  <TeamLogo
                    logo={match.homeTeam.logo}
                    name={match.homeTeam.name}
                    color={match.homeTeam.color}
                    nickname={match.homeTeam.nickname}
                  />
                </div>

                <div className="mx-3 shrink-0">
                  <span className="text-sm text-muted-foreground font-medium px-2">vs</span>
                </div>

                {/* Away team */}
                <div className="flex-1 flex items-center gap-2">
                  <TeamLogo
                    logo={match.awayTeam.logo}
                    name={match.awayTeam.name}
                    color={match.awayTeam.color}
                    nickname={match.awayTeam.nickname}
                  />
                  <span className="text-sm font-medium truncate">{match.awayTeam.nickname}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Registration Dialog */}
      <MatchStatsDialog
        match={match}
        open={statsOpen}
        onOpenChange={setStatsOpen}
      />
    </>
  )
}

function CalendarioSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-12 rounded-full" />
        ))}
      </div>
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-24" />
            </div>
            <div className="flex items-center mt-3">
              <Skeleton className="h-4 w-16 ml-auto" />
              <Skeleton className="h-7 w-14 mx-3" />
              <Skeleton className="h-4 w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
