'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchTeams, fetchTeamDetail, type TeamData, type TeamDetail, type PlayerData } from '@/lib/api'
import { useAppStore } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Users, ArrowLeft, TrendingUp, Target, Flame } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const POSITION_GROUPS: { key: string; label: string; positions: string[] }[] = [
  { key: 'pitchers', label: 'Lanzadores', positions: ['P'] },
  { key: 'catchers', label: 'Receptores', positions: ['C'] },
  { key: 'bases', label: 'Bases', positions: ['1B', '2B', '3B'] },
  { key: 'shortstop', label: 'Campocorto', positions: ['SS'] },
  { key: 'outfield', label: 'Jardineros', positions: ['LF', 'CF', 'RF'] },
  { key: 'dh', label: 'Bateador Designado', positions: ['DH'] },
]

const BATS_LABELS: Record<string, string> = {
  R: 'Derecha',
  L: 'Zurda',
  S: 'Switch',
}

const THROWS_LABELS: Record<string, string> = {
  R: 'Derecha',
  L: 'Zurda',
}

export default function EquiposTab() {
  const { selectedTeamId, setSelectedTeamId } = useAppStore()

  const { data: teams, isLoading, error } = useQuery({
    queryKey: ['teams'],
    queryFn: fetchTeams,
  })

  if (isLoading) return <EquiposSkeleton />
  if (error) return <div className="p-4 text-center text-muted-foreground">Error al cargar equipos</div>
  if (!teams) return null

  // If a team is selected, show detail
  if (selectedTeamId) {
    return <TeamDetailPanel teamId={selectedTeamId} onBack={() => setSelectedTeamId(null)} />
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {teams.map((team, index) => (
          <TeamCard key={team.id} team={team} index={index} onClick={() => setSelectedTeamId(team.id)} />
        ))}
      </div>
    </motion.div>
  )
}

function TeamCard({ team, index, onClick }: { team: TeamData; index: number; onClick: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.03 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card
        className="rounded-2xl shadow-sm border-0 cursor-pointer overflow-hidden hover:shadow-md transition-shadow"
        onClick={onClick}
      >
        {/* Color accent bar */}
        <div className="h-1.5" style={{ backgroundColor: team.color }} />
        <CardContent className="p-3 text-center">
          {/* Team avatar */}
          <div
            className="w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center text-white font-bold text-lg"
            style={{ backgroundColor: team.color }}
          >
            {team.shortName.charAt(0)}
          </div>
          <p className="text-sm font-bold truncate">{team.name}</p>
          <p className="text-xs text-muted-foreground mb-2">{team.shortName}</p>
          <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground mb-2">
            <Users className="h-3 w-3" />
            {team.playerCount} jugadores
          </div>
          <div className="flex items-center justify-center gap-2 text-xs">
            <Badge variant="secondary" className="bg-green-100 text-green-700 text-[10px] px-1.5">
              {team.won}G
            </Badge>
            <Badge variant="secondary" className="bg-red-100 text-red-600 text-[10px] px-1.5">
              {team.lost}P
            </Badge>
            <Badge variant="secondary" className="bg-gray-100 text-gray-600 text-[10px] px-1.5">
              {team.pct.toFixed(3).replace(/^0/, '')}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function TeamDetailPanel({ teamId, onBack }: { teamId: string; onBack: () => void }) {
  const { setSelectedPlayerId, setActiveTab } = useAppStore()
  const { data: team, isLoading } = useQuery({
    queryKey: ['team', teamId],
    queryFn: () => fetchTeamDetail(teamId),
  })

  if (isLoading) return <TeamDetailSkeleton />
  if (!team) return <div className="p-4 text-center text-muted-foreground">Equipo no encontrado</div>

  // Group players by position
  const playersByGroup = POSITION_GROUPS.map(group => ({
    ...group,
    players: team.players.filter(p => group.positions.includes(p.position)),
  })).filter(g => g.players.length > 0)

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ duration: 0.25 }}
      className="space-y-4 pb-2"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
          style={{ backgroundColor: team.color }}
        >
          {team.shortName.charAt(0)}
        </div>
        <div>
          <h2 className="text-lg font-bold">{team.name}</h2>
          <p className="text-xs text-muted-foreground">{team.shortName}</p>
        </div>
      </div>

      {/* Stats grid */}
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <div className="grid grid-cols-4 gap-3 text-center">
            <StatItem label="J" value={team.stats.played} />
            <StatItem label="G" value={team.stats.won} color="text-green-600" />
            <StatItem label="P" value={team.stats.lost} color="text-red-500" />
            <StatItem label="PCT" value={team.stats.pct.toFixed(3).replace(/^0/, '')} />
          </div>
          <Separator className="my-3" />
          <div className="grid grid-cols-3 gap-3 text-center">
            <StatItem label="CA" value={team.stats.runsFor} icon={<Target className="h-3 w-3" />} />
            <StatItem label="CP" value={team.stats.runsAgainst} />
            <StatItem label="DC" value={team.stats.runDiff > 0 ? `+${team.stats.runDiff}` : `${team.stats.runDiff}`} color={team.stats.runDiff > 0 ? 'text-green-600' : team.stats.runDiff < 0 ? 'text-red-500' : undefined} />
          </div>
          <Separator className="my-3" />
          <div className="grid grid-cols-2 gap-3 text-center">
            <StatItem label="HR" value={team.stats.teamHR} icon={<Flame className="h-3 w-3" />} />
            <StatItem label="RBI" value={team.stats.teamRBI} />
          </div>
        </CardContent>
      </Card>

      {/* Recent Results */}
      {team.recentResults.length > 0 && (
        <Card className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold flex items-center gap-1.5 mb-3">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Resultados Recientes
            </h3>
            <div className="space-y-2">
              {team.recentResults.map((result, i) => {
                const isWin = result.isHome
                  ? result.homeScore > result.awayScore
                  : result.awayScore > result.homeScore
                const isLoss = result.isHome
                  ? result.homeScore < result.awayScore
                  : result.awayScore < result.homeScore

                const teamRuns = result.isHome ? result.homeScore : result.awayScore
                const teamHits = result.isHome ? result.homeHits : result.awayHits
                const teamErrors = result.isHome ? result.homeErrors : result.awayErrors
                const oppRuns = result.isHome ? result.awayScore : result.homeScore
                const oppHits = result.isHome ? result.awayHits : result.homeHits
                const oppErrors = result.isHome ? result.awayErrors : result.homeErrors

                return (
                  <div key={i} className="py-2 border-b last:border-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: result.opponentColor }}
                        />
                        <span className="text-xs text-muted-foreground">
                          {result.isHome ? 'vs' : '@'}
                        </span>
                        <span className="text-sm">{result.opponent}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold">{result.homeScore} - {result.awayScore}</span>
                        <Badge
                          className={`text-[10px] px-1.5 ${
                            isWin ? 'bg-green-100 text-green-700' :
                            isLoss ? 'bg-red-100 text-red-600' :
                            'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {isWin ? 'G' : 'P'}
                        </Badge>
                      </div>
                    </div>
                    {/* R-H-E line */}
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground pl-5">
                      <span>R {teamRuns}-{oppRuns}</span>
                      <span>H {teamHits}-{oppHits}</span>
                      <span>E {teamErrors}-{oppErrors}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Squad by Position */}
      {playersByGroup.map(group => (
        <Card key={group.key} className="rounded-2xl shadow-sm border-0">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold mb-2">{group.label}</h3>
            <div className="space-y-1">
              {group.players.map(player => (
                <div
                  key={player.id}
                  className="flex items-center justify-between py-1.5 border-b last:border-0 cursor-pointer hover:bg-gray-50 rounded-lg px-1 -mx-1 transition-colors"
                  onClick={() => {
                    setSelectedPlayerId(player.id)
                    setActiveTab('jugadores')
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-muted-foreground w-5 text-right">{player.number}</span>
                    <span className="text-sm">{player.firstName} {player.lastName}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <span>Batea: {BATS_LABELS[player.bats] || player.bats}</span>
                    <span>Lanza: {THROWS_LABELS[player.throws] || player.throws}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </motion.div>
  )
}

function StatItem({ label, value, color, icon }: { label: string; value: string | number; color?: string; icon?: React.ReactNode }) {
  return (
    <div>
      <p className={`text-lg font-bold ${color || ''}`}>{value}</p>
      <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-0.5">
        {icon}
        {label}
      </p>
    </div>
  )
}

function EquiposSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <Card key={i} className="rounded-2xl shadow-sm border-0">
          <Skeleton className="h-1.5 w-full rounded-t-2xl" />
          <CardContent className="p-3 text-center">
            <Skeleton className="w-12 h-12 rounded-full mx-auto mb-2" />
            <Skeleton className="h-4 w-20 mx-auto mb-1" />
            <Skeleton className="h-3 w-10 mx-auto" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function TeamDetailSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton className="w-8 h-8 rounded-full" />
        <Skeleton className="w-10 h-10 rounded-full" />
        <div>
          <Skeleton className="h-5 w-32 mb-1" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
      <Card className="rounded-2xl shadow-sm border-0">
        <CardContent className="p-4">
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="text-center">
                <Skeleton className="h-6 w-8 mx-auto mb-1" />
                <Skeleton className="h-3 w-6 mx-auto" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
