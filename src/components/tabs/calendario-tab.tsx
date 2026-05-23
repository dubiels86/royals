'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchMatches, updateGame, type MatchData } from '@/lib/api'
import { useAppStore } from '@/lib/store'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Calendar, Clock, Zap, FileText, Pencil, CheckCircle2, Loader2, Lock, Share2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import Image from 'next/image'
import MatchStatsDialog from '@/components/match-stats-dialog'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/lib/auth-context'

// Share calendar function
function shareCalendar(round: number, matches: MatchData[]) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : ''
  const title = `⚾ Jornada ${round} - Estrellas de la Capital`
  
  const matchLines = matches.map(m => {
    const date = format(new Date(m.date), "d MMM HH:mm", { locale: es })
    if (m.status === 'FINISHED' || m.status === 'LIVE') {
      return `${m.homeTeam.nickname} ${m.homeScore} - ${m.awayScore} ${m.awayTeam.nickname} (${date})`
    }
    return `${m.homeTeam.nickname} vs ${m.awayTeam.nickname} (${date})`
  }).join('\n')
  
  const text = `${title}\n\n${matchLines}\n\n${baseUrl}`

  // Try native share API first
  if (typeof navigator !== 'undefined' && navigator.share) {
    navigator.share({
      title,
      text: matchLines,
      url: baseUrl,
    }).catch(() => {
      // User cancelled or not supported, fallback to WhatsApp
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
    })
  } else {
    // Fallback to WhatsApp
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }
}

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
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {filteredMatches.filter(m => m.status === 'FINISHED').length}/{filteredMatches.length} jugados
          </span>
          <button
            onClick={() => shareCalendar(activeRound, filteredMatches)}
            className="p-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-600 transition-colors"
            title="Compartir calendario"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
        </div>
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
  const { isAdmin } = useAuth()
  const [statsOpen, setStatsOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const isFinished = match.status === 'FINISHED'
  const isLive = match.status === 'LIVE'
  const isScheduled = match.status === 'SCHEDULED'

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
            {/* Status badge + Action buttons */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {isLive ? (
                  <Badge className="bg-green-500 text-white text-[10px] px-2 py-0.5">
                    <Zap className="h-3 w-3 mr-0.5" />
                    EN VIVO
                  </Badge>
                ) : isFinished ? (
                  <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                    <CheckCircle2 className="h-3 w-3 mr-0.5" />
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

              {/* Action buttons */}
              <div className="flex items-center gap-1">
                {isAdmin ? (
                  <>
                    {/* Edit game result button */}
                    <button
                      onClick={() => setEditOpen(true)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors"
                      title="Editar resultado"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>

                    {/* Register Stats button */}
                    <button
                      onClick={() => setStatsOpen(true)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium bg-green-50 text-green-700 hover:bg-green-100 transition-colors"
                      title="Registrar estadísticas"
                    >
                      <FileText className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Lock className="h-3 w-3" />
                    <span>solo admin</span>
                  </div>
                )}
              </div>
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
                      <th className="text-center font-medium pb-1 w-8">E</th>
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
                      <td className="text-center font-bold py-1.5 text-red-400">{match.homeErrors || 0}</td>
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
                      <td className="text-center font-bold py-1.5 text-red-400">{match.awayErrors || 0}</td>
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

      {/* Edit Game Result Dialog */}
      <EditGameDialog
        match={match}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      {/* Stats Registration Dialog */}
      <MatchStatsDialog
        match={match}
        open={statsOpen}
        onOpenChange={setStatsOpen}
      />
    </>
  )
}

// Edit Game Result Dialog
function EditGameDialog({ match, open, onOpenChange }: { match: MatchData; open: boolean; onOpenChange: (open: boolean) => void }) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    home_score: String(match.homeScore || 0),
    away_score: String(match.awayScore || 0),
    home_hits: String(match.homeHits || 0),
    away_hits: String(match.awayHits || 0),
    home_errors: String(match.homeErrors || 0),
    away_errors: String(match.awayErrors || 0),
  })
  const [finalize, setFinalize] = useState(match.status === 'FINISHED')

  // Update form when match changes
  useState(() => {
    setForm({
      home_score: String(match.homeScore || 0),
      away_score: String(match.awayScore || 0),
      home_hits: String(match.homeHits || 0),
      away_hits: String(match.awayHits || 0),
      home_errors: String(match.homeErrors || 0),
      away_errors: String(match.awayErrors || 0),
    })
    setFinalize(match.status === 'FINISHED')
  })

  const handleSave = async () => {
    try {
      setSaving(true)
      const data: any = {
        home_score: parseInt(form.home_score) || 0,
        away_score: parseInt(form.away_score) || 0,
        home_hits: parseInt(form.home_hits) || 0,
        away_hits: parseInt(form.away_hits) || 0,
        home_errors: parseInt(form.home_errors) || 0,
        away_errors: parseInt(form.away_errors) || 0,
      }

      if (finalize) {
        data.status = 'finished'
      }

      await updateGame(match.id, data)
      queryClient.invalidateQueries({ queryKey: ['matches'] })
      queryClient.invalidateQueries({ queryKey: ['league'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      onOpenChange(false)

      toast({
        title: finalize ? 'Partido finalizado' : 'Resultado actualizado',
        description: `${match.homeTeam.nickname} ${data.home_score} - ${data.away_score} ${match.awayTeam.nickname}`,
      })
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'No se pudo actualizar el partido',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-green-500" />
            Editar Resultado
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Teams header */}
          <div className="flex items-center justify-between text-sm font-bold">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: match.homeTeam.color }} />
              <span>{match.homeTeam.nickname}</span>
            </div>
            <span className="text-muted-foreground">vs</span>
            <div className="flex items-center gap-2">
              <span>{match.awayTeam.nickname}</span>
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: match.awayTeam.color }} />
            </div>
          </div>

          {/* Score inputs: R, H, E */}
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div />
              <div className="grid grid-cols-2 gap-1">
                <p className="text-[10px] text-muted-foreground font-medium">Local</p>
                <p className="text-[10px] text-muted-foreground font-medium">Visit.</p>
              </div>
              <div />
            </div>

            {/* Runs */}
            <div className="grid grid-cols-3 gap-2 items-center">
              <Label className="text-xs font-medium text-right">Carreras (R)</Label>
              <div className="grid grid-cols-2 gap-1">
                <Input
                  type="number"
                  value={form.home_score}
                  onChange={(e) => setForm(prev => ({ ...prev, home_score: e.target.value }))}
                  className="h-8 text-center text-sm"
                  min={0}
                />
                <Input
                  type="number"
                  value={form.away_score}
                  onChange={(e) => setForm(prev => ({ ...prev, away_score: e.target.value }))}
                  className="h-8 text-center text-sm"
                  min={0}
                />
              </div>
              <div />
            </div>

            {/* Hits */}
            <div className="grid grid-cols-3 gap-2 items-center">
              <Label className="text-xs font-medium text-right">Hits (H)</Label>
              <div className="grid grid-cols-2 gap-1">
                <Input
                  type="number"
                  value={form.home_hits}
                  onChange={(e) => setForm(prev => ({ ...prev, home_hits: e.target.value }))}
                  className="h-8 text-center text-sm"
                  min={0}
                />
                <Input
                  type="number"
                  value={form.away_hits}
                  onChange={(e) => setForm(prev => ({ ...prev, away_hits: e.target.value }))}
                  className="h-8 text-center text-sm"
                  min={0}
                />
              </div>
              <div />
            </div>

            {/* Errors */}
            <div className="grid grid-cols-3 gap-2 items-center">
              <Label className="text-xs font-medium text-right">Errores (E)</Label>
              <div className="grid grid-cols-2 gap-1">
                <Input
                  type="number"
                  value={form.home_errors}
                  onChange={(e) => setForm(prev => ({ ...prev, home_errors: e.target.value }))}
                  className="h-8 text-center text-sm"
                  min={0}
                />
                <Input
                  type="number"
                  value={form.away_errors}
                  onChange={(e) => setForm(prev => ({ ...prev, away_errors: e.target.value }))}
                  className="h-8 text-center text-sm"
                  min={0}
                />
              </div>
              <div />
            </div>
          </div>

          {/* Finalize toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border">
            <div>
              <p className="text-sm font-medium">Finalizar partido</p>
              <p className="text-[10px] text-muted-foreground">Marcar como terminado y actualizar tabla de posiciones</p>
            </div>
            <button
              onClick={() => setFinalize(!finalize)}
              className={`w-10 h-6 rounded-full transition-colors relative ${
                finalize ? 'bg-green-500' : 'bg-gray-300'
              }`}
            >
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${
                finalize ? 'translate-x-5' : 'translate-x-1'
              }`} />
            </button>
          </div>
        </div>

        <DialogFooter className="gap-2 mt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving} className="bg-green-500 hover:bg-green-600">
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <CheckCircle2 className="h-4 w-4 mr-1" />}
            {saving ? 'Guardando...' : finalize ? 'Finalizar Partido' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
