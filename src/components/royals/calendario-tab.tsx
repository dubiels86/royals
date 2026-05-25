'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchMatches, type MatchData } from '@/lib/api'
import { useAppStore, ROYALS_TEAM_ID, ROYALS_COLOR } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Calendar, Clock, Zap, CheckCircle2, Share2, ChevronRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Image from 'next/image'

export default function CalendarioTab() {
  const { selectedRound, setSelectedRound } = useAppStore()
  const [showAll, setShowAll] = useState(false)

  const { data: matches, isLoading, error } = useQuery({
    queryKey: ['matches'],
    queryFn: () => fetchMatches(),
  })

  if (isLoading) return <CalendarioSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar calendario</div>
  if (!matches) return null

  // Filter only Royals games
  const royalsGames = matches.filter(
    (m: MatchData) => m.homeTeam.id === ROYALS_TEAM_ID || m.awayTeam.id === ROYALS_TEAM_ID
  )

  // Get unique rounds from Royals games
  const rounds = [...new Set(royalsGames.map(m => m.round))].sort((a, b) => a - b)
  const activeRound = selectedRound || rounds[0]

  const filteredGames = royalsGames.filter(m => m.round === activeRound)

  // Count W/L for finished games
  const finished = royalsGames.filter(m => m.status === 'FINISHED')
  const wins = finished.filter(m => {
    const isHome = m.homeTeam.id === ROYALS_TEAM_ID
    return isHome ? m.homeScore > m.awayScore : m.awayScore > m.homeScore
  }).length
  const losses = finished.length - wins

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4 pb-2"
    >
      {/* Record summary */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-3">
          <Badge className="font-bold text-xs bg-green-100 text-green-700 border-0">{wins}G</Badge>
          <Badge className="font-bold text-xs bg-red-100 text-red-700 border-0">{losses}P</Badge>
        </div>
        <span className="text-xs text-muted-foreground">
          {finished.length} juegos jugados
        </span>
      </div>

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
                    ? 'text-white shadow-sm'
                    : 'bg-white text-muted-foreground hover:bg-gray-50 border'
                }`}
                style={round === activeRound ? { backgroundColor: ROYALS_COLOR } : {}}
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
          <Calendar className="h-4 w-4" style={{ color: ROYALS_COLOR }} />
          Jornada {activeRound}
        </h3>
        <button
          onClick={() => shareCalendar(activeRound, filteredGames)}
          className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          style={{ color: ROYALS_COLOR }}
          title="Compartir"
        >
          <Share2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Match Cards */}
      <div className="space-y-2">
        <AnimatePresence mode="popLayout">
          {filteredGames.map((match, index) => (
            <RoyalsMatchCard key={match.id} match={match} index={index} />
          ))}
        </AnimatePresence>
      </div>

      {filteredGames.length === 0 && (
        <div className="text-center py-8 text-muted-foreground text-sm">
          No hay partidos para esta jornada
        </div>
      )}
    </motion.div>
  )
}

function RoyalsMatchCard({ match, index }: { match: MatchData; index: number }) {
  const isHome = match.homeTeam.id === ROYALS_TEAM_ID
  const opponent = isHome ? match.awayTeam : match.homeTeam
  const royalsScore = isHome ? match.homeScore : match.awayScore
  const oppScore = isHome ? match.awayScore : match.homeScore
  const isFinished = match.status === 'FINISHED'
  const isLive = match.status === 'LIVE'
  const isScheduled = match.status === 'SCHEDULED'
  const won = isFinished && royalsScore > oppScore

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ delay: index * 0.03 }}
    >
      <Card className={`rounded-2xl shadow-sm border-0 overflow-hidden ${
        won ? 'ring-1 ring-green-300' : isLive ? 'ring-1 ring-green-400' : ''
      }`}>
        <CardContent className="p-3">
          {/* Status + Date */}
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              {isLive ? (
                <Badge className="bg-green-500 text-white text-[10px] px-2 py-0.5">
                  <Zap className="h-3 w-3 mr-0.5" />
                  EN VIVO
                </Badge>
              ) : isFinished ? (
                <Badge variant="secondary" className={`text-[10px] px-2 py-0.5 ${
                  won ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  <CheckCircle2 className="h-3 w-3 mr-0.5" />
                  {won ? 'Victoria' : 'Derrota'}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[10px] px-2 py-0.5 text-muted-foreground">
                  <Clock className="h-3 w-3 mr-0.5" />
                  Programado
                </Badge>
              )}
              <span className="text-[10px] text-muted-foreground">
                {isHome ? '🏠 Local' : '✈️ Visitante'}
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground">
              {format(new Date(match.date), "d MMM, HH:mm", { locale: es })}
            </span>
          </div>

          {/* Match content - from Royals perspective */}
          {(isFinished || isLive) ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {opponent.logo ? (
                  <Image src={opponent.logo} alt={opponent.name} width={32} height={32} className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: opponent.color }}>
                    {opponent.nickname.charAt(0)}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold">vs {opponent.nickname}</p>
                  <p className="text-[10px] text-muted-foreground">{opponent.name}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2">
                  <span className={`text-xl font-black ${won ? 'text-green-600' : isLive ? 'text-green-500' : 'text-red-500'}`}>
                    {royalsScore}
                  </span>
                  <span className="text-sm text-muted-foreground">-</span>
                  <span className="text-xl font-black text-slate-700">{oppScore}</span>
                </div>
                {(match.homeHits > 0 || match.awayHits > 0) && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    H: {isHome ? match.homeHits : match.awayHits}-{isHome ? match.awayHits : match.homeHits} 
                    E: {isHome ? (match.homeErrors || 0) : (match.awayErrors || 0)}-{isHome ? (match.awayErrors || 0) : (match.homeErrors || 0)}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {opponent.logo ? (
                  <Image src={opponent.logo} alt={opponent.name} width={32} height={32} className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: opponent.color }}>
                    {opponent.nickname.charAt(0)}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold">vs {opponent.nickname}</p>
                  <p className="text-[10px] text-muted-foreground">{opponent.name}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

function shareCalendar(round: number, matches: MatchData[]) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const title = `⚾ Jornada ${round} - Royals del Cerro`
  
  const matchLines = matches.map(m => {
    const isHome = m.homeTeam.id === ROYALS_TEAM_ID
    const opp = isHome ? m.awayTeam.nickname : m.homeTeam.nickname
    const date = format(new Date(m.date), "d MMM HH:mm", { locale: es })
    if (m.status === 'FINISHED' || m.status === 'LIVE') {
      const rScore = isHome ? m.homeScore : m.awayScore
      const oScore = isHome ? m.awayScore : m.homeScore
      return `Royals ${rScore} - ${oScore} ${opp} (${date})`
    }
    return `Royals vs ${opp} (${date})`
  }).join('\n')
  
  const text = `${title}\n\n${matchLines}\n\n${baseUrl}`

  if (typeof navigator !== 'undefined' && navigator.share) {
    navigator.share({ title, text: matchLines, url: baseUrl }).catch(() => {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
    })
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }
}

function CalendarioSkeleton() {
  return (
    <div className="space-y-4 pb-2">
      <Skeleton className="h-8 w-40 rounded-xl" />
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-12 rounded-full" />
        ))}
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i} className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4">
            <Skeleton className="h-4 w-28 mb-3" />
            <div className="flex items-center justify-between">
              <Skeleton className="h-8 w-8 rounded-full" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-6 w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
