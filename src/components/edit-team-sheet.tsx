'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateTeam, type UpdateTeamPayload } from '@/lib/api'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Loader2, Upload } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

interface EditTeamSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  team: {
    id: string
    name: string
    shortName: string
    logo: string | null
    color: string
    stadium: string | null
  } | null
}

export default function EditTeamSheet({ open, onOpenChange, team }: EditTeamSheetProps) {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [name, setName] = useState('')
  const [nickname, setNickname] = useState('')
  const [logo, setLogo] = useState('')
  const [color, setColor] = useState('')
  const [stadium, setStadium] = useState('')

  // Pre-fill form when team changes
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && team) {
      setName(team.name || '')
      setNickname(team.shortName || '')
      setLogo(team.logo || '')
      setColor(team.color || '#22c55e')
      setStadium(team.stadium || '')
    }
    onOpenChange(isOpen)
  }

  const updateMutation = useMutation({
    mutationFn: (data: UpdateTeamPayload) => updateTeam(team!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team', team!.id] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
      queryClient.invalidateQueries({ queryKey: ['league'] })
      toast({ title: 'Equipo actualizado', description: 'Los datos del equipo se guardaron correctamente.' })
      onOpenChange(false)
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message || 'No se pudo actualizar el equipo.', variant: 'destructive' })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: UpdateTeamPayload = {}
    if (name.trim()) data.name = name.trim()
    if (nickname.trim()) data.nickname = nickname.trim()
    // Allow logo to be set to empty string (to remove), or a URL
    if (logo !== (team?.logo || '')) data.logo = logo.trim() || null
    if (color.trim()) data.color = color.trim()
    if (stadium !== (team?.stadium || '')) data.stadium = stadium.trim() || null

    if (Object.keys(data).length === 0) {
      toast({ title: 'Sin cambios', description: 'No hay datos para actualizar.' })
      return
    }

    updateMutation.mutate(data)
  }

  if (!team) return null

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Editar Equipo</SheetTitle>
          <SheetDescription>Actualiza los datos del equipo {team.name}</SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="px-4 space-y-4">
          {/* Logo Preview */}
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shrink-0 overflow-hidden border-2"
              style={{ backgroundColor: color || team.color }}
            >
              {logo ? (
                <img src={logo} alt="Logo" className="w-full h-full object-cover rounded-xl" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
              ) : (
                <span>{(nickname || team.shortName).charAt(0)}</span>
              )}
            </div>
            <div className="flex-1">
              <Label htmlFor="logo" className="text-xs text-muted-foreground flex items-center gap-1">
                <Upload className="h-3 w-3" />
                URL del Logo
              </Label>
              <Input
                id="logo"
                placeholder="https://ejemplo.com/logo.png"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name">Nombre del Equipo</Label>
            <Input
              id="name"
              placeholder="Nombre completo"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Nickname */}
          <div className="space-y-1.5">
            <Label htmlFor="nickname">Abreviatura / Apodo</Label>
            <Input
              id="nickname"
              placeholder="Ej: ESC, LDM, etc."
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>

          {/* Color */}
          <div className="space-y-1.5">
            <Label htmlFor="color">Color del Equipo</Label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                id="colorPicker"
                value={color || team.color}
                onChange={(e) => setColor(e.target.value)}
                className="w-10 h-10 rounded-lg border cursor-pointer"
              />
              <Input
                id="color"
                placeholder="#22c55e"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="flex-1"
              />
            </div>
          </div>

          {/* Stadium */}
          <div className="space-y-1.5">
            <Label htmlFor="stadium">Estadio</Label>
            <Input
              id="stadium"
              placeholder="Nombre del estadio"
              value={stadium}
              onChange={(e) => setStadium(e.target.value)}
            />
          </div>
        </form>

        <SheetFooter className="flex-row gap-2 px-4 pb-6">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => onOpenChange(false)}
            disabled={updateMutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            className="flex-1 bg-green-500 hover:bg-green-600"
            onClick={handleSubmit}
            disabled={updateMutation.isPending}
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-1" />
                Guardando...
              </>
            ) : (
              'Guardar'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
