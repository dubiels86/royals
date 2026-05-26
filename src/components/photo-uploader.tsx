'use client'

import { useState, useRef, useCallback } from 'react'
import { Camera, X, Upload, Loader2 } from 'lucide-react'
import Image from 'next/image'
import { useToast } from '@/hooks/use-toast'

interface PhotoUploaderProps {
  currentPhoto?: string | null
  onPhotoChange: (photoUrl: string | null) => void
  size?: 'sm' | 'md' | 'lg'
  teamColor?: string
  initials?: string
}

export function PhotoUploader({
  currentPhoto,
  onPhotoChange,
  size = 'md',
  teamColor = '#22c55e',
  initials = '?',
}: PhotoUploaderProps) {
  const [preview, setPreview] = useState<string | null>(currentPhoto || null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const sizeClasses = {
    sm: 'w-16 h-16 text-lg',
    md: 'w-24 h-24 text-2xl',
    lg: 'w-32 h-32 text-3xl',
  }

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      toast({ title: 'Formato no válido', description: 'Use JPG, PNG, WebP o GIF', variant: 'destructive' })
      return
    }

    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: 'Archivo muy grande', description: 'Máximo 5MB', variant: 'destructive' })
      return
    }

    // Show local preview immediately
    const localPreview = URL.createObjectURL(file)
    setPreview(localPreview)

    // Upload to server
    try {
      setUploading(true)
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', 'players')

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Error al subir foto' }))
        throw new Error(err.error || 'Error al subir foto')
      }

      const data = await res.json()
      onPhotoChange(data.url)
      toast({ title: 'Foto subida', description: 'La foto se subió correctamente' })
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'No se pudo subir la foto', variant: 'destructive' })
      // Revert preview on error
      setPreview(currentPhoto || null)
      onPhotoChange(currentPhoto || null)
    } finally {
      setUploading(false)
      // Reset file input so the same file can be selected again
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }, [currentPhoto, onPhotoChange, toast])

  const handleRemove = useCallback(() => {
    setPreview(null)
    onPhotoChange(null)
  }, [onPhotoChange])

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={`relative ${sizeClasses[size]} rounded-full overflow-hidden group cursor-pointer`}
        onClick={() => !uploading && fileInputRef.current?.click()}
      >
        {preview ? (
          <Image
            src={preview}
            alt="Foto de perfil"
            fill
            className="object-cover"
            sizes="128px"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: teamColor }}
          >
            {initials}
          </div>
        )}

        {/* Overlay */}
        {!uploading && (
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Camera className="h-6 w-6 text-white" />
          </div>
        )}

        {/* Loading overlay */}
        {uploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Loader2 className="h-6 w-6 text-white animate-spin" />
          </div>
        )}

        {/* Remove button */}
        {preview && !uploading && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              handleRemove()
            }}
            className="absolute top-0 right-0 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md hover:bg-red-600 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleFileSelect}
      />

      {!preview && (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center gap-1 disabled:opacity-50"
        >
          <Upload className="h-3 w-3" />
          Subir foto
        </button>
      )}
    </div>
  )
}
