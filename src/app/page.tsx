'use client'

import { useAppStore, type TabId } from '@/lib/store'
import { useAuth } from '@/lib/auth-context'
import { Trophy, Calendar, Users, CircleUser, BarChart3, LogIn, LogOut, Shield, BookOpen } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import LigaTab from '@/components/tabs/liga-tab'
import CalendarioTab from '@/components/tabs/calendario-tab'
import EquiposTab from '@/components/tabs/equipos-tab'
import JugadoresTab from '@/components/tabs/jugadores-tab'
import EstadisticasTab from '@/components/tabs/estadisticas-tab'
import Image from 'next/image'
import UserManual from '@/components/user-manual'

const TABS: { id: TabId; label: string; icon: typeof Trophy }[] = [
  { id: 'liga', label: 'Liga', icon: Trophy },
  { id: 'calendario', label: 'Calendario', icon: Calendar },
  { id: 'equipos', label: 'Equipos', icon: Users },
  { id: 'jugadores', label: 'Jugadores', icon: CircleUser },
  { id: 'estadisticas', label: 'Estadísticas', icon: BarChart3 },
]

function TabContent({ tab }: { tab: TabId }) {
  switch (tab) {
    case 'liga':
      return <LigaTab />
    case 'calendario':
      return <CalendarioTab />
    case 'equipos':
      return <EquiposTab />
    case 'jugadores':
      return <JugadoresTab />
    case 'estadisticas':
      return <EstadisticasTab />
    default:
      return null
  }
}

export default function Home() {
  const { activeTab, setActiveTab } = useAppStore()
  const { isAdmin, isAuthenticated, userName, userImage, login, logout } = useAuth()
  const [manualOpen, setManualOpen] = useState(false)

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* App Container - max-w-lg for phone-like feel on desktop */}
      <div className="w-full max-w-lg mx-auto flex flex-col min-h-screen bg-gray-50 relative">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100">
          <div className="flex items-center justify-between py-3 px-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center">
                <span className="text-sm">⚾</span>
              </div>
              <div>
                <h1 className="text-base font-bold leading-tight">Estrellas de la Capital</h1>
                <p className="text-[10px] text-muted-foreground leading-none">Temporada 2025-2026</p>
              </div>
            </div>

            {/* Manual + Auth buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setManualOpen(true)}
                className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                title="Manual de usuario"
              >
                <BookOpen className="h-4 w-4 text-gray-500" />
              </button>
              {isAdmin && (
                <div className="flex items-center gap-1 px-2 py-1 bg-green-50 rounded-full">
                  <Shield className="h-3 w-3 text-green-600" />
                  <span className="text-[10px] font-medium text-green-700">Admin</span>
                </div>
              )}
              {isAuthenticated ? (
                <button
                  onClick={() => logout()}
                  className="flex items-center gap-1.5"
                  title={`Cerrar sesión (${userName})`}
                >
                  {userImage ? (
                    <div className="w-7 h-7 rounded-full overflow-hidden ring-2 ring-green-400">
                      <Image src={userImage} alt={userName || 'Admin'} width={28} height={28} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center ring-2 ring-green-400">
                      <span className="text-[10px] font-bold text-white">{userName?.charAt(0) || 'A'}</span>
                    </div>
                  )}
                </button>
              ) : (
                <button
                  onClick={() => login()}
                  className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
                  title="Iniciar sesión como administrador"
                >
                  <LogIn className="h-3.5 w-3.5 text-gray-600" />
                  <span className="text-[11px] font-medium text-gray-600">Admin</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-3 py-3 pb-20 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2 }}
            >
              <TabContent tab={activeTab} />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Bottom Tab Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-bottom">
          <div className="max-w-lg mx-auto">
            <div className="flex items-center justify-around px-2 pt-1.5 pb-1.5">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id
                const Icon = tab.icon

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="flex flex-col items-center justify-center gap-0.5 py-1 px-3 min-w-[56px] transition-all"
                  >
                    <div className={`p-1 rounded-xl transition-all ${isActive ? 'bg-green-50' : ''}`}>
                      <Icon
                        className={`h-5 w-5 transition-colors ${
                          isActive ? 'text-green-500' : 'text-gray-400'
                        }`}
                        fill={isActive ? 'currentColor' : 'none'}
                        strokeWidth={isActive ? 2.5 : 2}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-medium transition-colors ${
                        isActive ? 'text-green-600' : 'text-gray-400'
                      }`}
                    >
                      {tab.label}
                    </span>
                    {isActive && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        className="h-0.5 w-4 bg-green-500 rounded-full mt-0.5"
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      />
                    )}
                  </button>
                )
              })}
            </div>
            {/* Safe area spacer for iOS */}
            <div className="h-[env(safe-area-inset-bottom)]" />
          </div>
        </nav>
      </div>

      {/* User Manual Dialog */}
      <UserManual open={manualOpen} onOpenChange={setManualOpen} />
    </div>
  )
}
