'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Lock, Shield, Loader2, AlertCircle } from 'lucide-react'

export default function LoginDialog() {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async () => {
    setLoading(true)
    setError('')

    try {
      const result = await signIn('credentials', {
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Contraseña incorrecta')
      } else {
        setOpen(false)
        setPassword('')
        // Reload to refresh session
        window.location.reload()
      }
    } catch (err) {
      setError('Error al iniciar sesión')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors"
          title="Iniciar sesión"
        >
          <Lock className="h-4 w-4 text-white/70" />
        </button>
      </DialogTrigger>
      <DialogContent className="bg-white border border-[#C41E3A]/15 text-slate-900 max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #C41E3A, #8B0000)' }}>
              <Shield className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-base font-bold">Acceso Admin</p>
              <p className="text-[10px] text-slate-400 font-normal">Royals del Cerro</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
              <p className="text-xs text-red-600 font-medium">{error}</p>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Contraseña de Administrador
            </label>
            <Input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              className="h-11 text-sm font-medium border-slate-200 focus:border-[#C41E3A]/40 focus:ring-[#C41E3A]/20"
              autoFocus
            />
          </div>

          <Button
            onClick={handleLogin}
            disabled={loading || !password}
            className="w-full h-11 text-sm font-bold bg-[#C41E3A] hover:bg-[#8B0000] text-white"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Shield className="h-4 w-4 mr-2" />
            )}
            Iniciar Sesión
          </Button>

          <p className="text-[10px] text-slate-400 text-center">
            Solo personal autorizado puede acceder
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
