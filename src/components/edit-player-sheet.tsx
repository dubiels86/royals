'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updatePlayer, type UpdatePlayerPayload } from '@/lib/api'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

const POSITIONS = [
  { value: 'P', label: 'Lanzador (P)' },
  { value: 'C', label: 'Receptor (C)' },
  { value: '1B', label: 'Primera Base (1B)' },
  { value: '2B', label: 'Segunda Base (2B)' },
  { value: '3B', label: 'Tercera Base (3B)' },
  { value: 'SS', label: 'Campocorto (SS)' },
  { value: 'LF', label: 'Jardinero Izq. (LF)' },
  { value: 'CF', label: 'Jardinero Central (CF)' },
  { value: 'RF', label: 'Jardinero Der. (RF)' },
  { value: 'DH', label: 'Bateador Designado (DH)' },
]

const BAT_OPTIONS = [
  { value: 'R', label: 'Derecha' },
  { value: 'L', label: 'Zurda' },
  { value: 'S', label: 'Switch' },
]

const THROW_OPTIONS = [
  { value: 'R', label: 'Derecha' },
  { value: 'L', label: 'Zurda' },
]

interface EditPlayerSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  player: {
    id: string
    firstName: string
    lastName: string
    number: number
    position: string
    bats: string
    throws: string
    teamName: string
    teamColor: string
  } | null
}

export default function EditPlayerSheet({ open, onOpenChange, player }: EditPlayerSheetProps) {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [nickname, setNickname] = useState('')
  const [number, setNumber] = useState('')
  const [position, setPosition] = useState('')
  const [batHand, setBatHand] = useState('')
  const [throwHand, setThrowHand] = useState('')
  const [photo, setPhoto] = useState('')

  // Pre-fill form when player changes
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && player) {
      setFirstName(player.firstName || '')
      setLastName(player.lastName || '')
      setNickname('')
      setNumber(String(player.number || ''))
      setPosition(player.position || 'DH')
      setBatHand(player.bats || 'R')
      setThrowHand(player.throws || 'R')
      setPhoto('')
    }
    onOpenChange(isOpen)
  }

  const updateMutation = useMutation({
    mutationFn: (data: UpdatePlayerPayload) => updatePlayer(player!.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['player', player!.id] })
      queryClient.invalidateQueries({ queryKey: ['players'] })
      queryClient.invalidateQueries({ queryKey: ['team'] })
      queryClient.invalidateQueries({ queryKey: ['league'] })
      queryClient.invalidateQueries({ queryKey: ['stats'] })
      toast({ title: 'Jugador actualizado', description: 'Los datos del jugador se guardaron correctamente.' })
      onOpenChange(false)
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message || 'No se pudo actualizar el jugador.', variant: 'destructive' })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const data: UpdatePlayerPayload = {}
    if (firstName.trim()) data.first_name = firstName.trim()
    if (lastName.trim()) data.last_name = lastName.trim()
    if (nickname.trim()) data.nickname = nickname.trim()
    if (number.trim() && !isNaN(Number(number))) data.number = Number(number)
    if (position) data.position = position
    if (batHand) data.bat_hand = batHand
    if (throwHand) data.throw_hand = throwHand
    if (photo.trim()) data.photo = photo.trim()

    if (Object.keys(data).length === 0) {
      toast({ title: 'Sin cambios', description: 'No hay datos para actualizar.' })
      return
    }

    updateMutation.mutate(data)
  }

  if (!player) return null

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Editar Jugador</SheetTitle>
          <SheetDescription>Actualiza los datos de {player.firstName} {player.lastName}</SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="px-4 space-y-4">
          {/* Photo Preview */}
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-xl shrink-0 overflow-hidden border-2"
              style={{ backgroundColor: player.teamColor }}
            >
              {photo ? (
                <img src={photo} alt="Foto" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
              ) : (
                `${player.firstName.charAt(0)}${player.lastName.charAt(0)}`
              )}
            </div>
            <div className="flex-1">
              <Label htmlFor="photo" className="text-xs text-muted-foreground">URL de Foto</Label>
              <Input
                id="photo"
                placeholder="https://ejemplo.com/foto.jpg"
                value={photo}
                onChange={(e) => setPhoto(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          {/* Name row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">Nombre</Label>
              <Input
                id="firstName"
                placeholder="Nombre"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Apellido</Label>
              <Input
                id="lastName"
                placeholder="Apellido"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          {/* Nickname */}
          <div className="space-y-1.5">
            <Label htmlFor="nickname">Apodo</Label>
            <Input
              id="nickname"
              placeholder="Apodo (opcional)"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>

          {/* Number + Position row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="number">Numero</Label>
              <Input
                id="number"
                type="number"
                placeholder="#"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                min={0}
                max={99}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Posicion</Label>
              <Select value={position} onValueChange={setPosition}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Posición" />
                </SelectTrigger>
                <SelectContent>
                  {POSITIONS.map(pos => (
                    <SelectItem key={pos.value} value={pos.value}>{pos.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Bats + Throws row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Batea</Label>
              <Select value={batHand} onValueChange={setBatHand}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Batea" />
                </SelectTrigger>
                <SelectContent>
                  {BAT_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Lanza</Label>
              <Select value={throwHand} onValueChange={setThrowHand}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Lanza" />
                </SelectTrigger>
                <SelectContent>
                  {THROW_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
