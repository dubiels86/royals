'use client'

import { useAppStore, type TabId, ROYALS_TEAM_ID, ROYALS_COLOR, ROYALS_LOGO } from '@/lib/store'
import { Home, Calendar, Users, BarChart3 } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useState } from 'react'
import Image from 'next/image'
import InicioTab from '@/components/royals/inicio-tab'
import CalendarioTab from '@/components/royals/calendario-tab'
import RosterTab from '@/components/royals/roster-tab'
import EstadisticasTab from '@/components/royals/estadisticas-tab'

const TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'calendario', label: 'Calendario', icon: Calendar },
  { id: 'roster', label: 'Roster', icon: Users },
  { id: 'estadisticas', label: 'Estadísticas', icon: BarChart3 },
]

function TabContent({ tab }: { tab: TabId }) {
  switch (tab) {
    case 'inicio':
      return <InicioTab />
    case 'calendario':
      return <CalendarioTab />
    case 'roster':
      return <RosterTab />
    case 'estadisticas':
      return <EstadisticasTab />
    default:
      return null
  }
}

export default function Home() {
  const { activeTab, setActiveTab } = useAppStore()

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <div className="w-full max-w-lg mx-auto flex flex-col min-h-screen relative">
        {/* Header - Royals branded */}
        <header className="sticky top-0 z-40 backdrop-blur-md border-b border-slate-200/60" style={{ backgroundColor: `${ROYALS_COLOR}f5` }}>
          <div className="flex items-center justify-between py-3 px-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-white/30 bg-white flex items-center justify-center">
                <Image
                  src={ROYALS_LOGO}
                  alt="Royals del Cerro"
                  width={36}
                  height={36}
                  className="w-9 h-9 rounded-full object-cover"
                />
              </div>
              <div>
                <h1 className="text-base font-bold text-white leading-tight tracking-wide">
                  ROYALS DEL CERRO
                </h1>
                <p className="text-[10px] text-blue-200 leading-none font-medium">
                  Estrellas de la Capital • 2026
                </p>
              </div>
            </div>

            {/* Crown icon */}
            <div className="flex items-center">
              <span className="text-2xl">👑</span>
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

        {/* Bottom Tab Bar - Royals branded */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200/60 safe-area-bottom" style={{ backgroundColor: `${ROYALS_COLOR}f8` }}>
          <div className="max-w-lg mx-auto">
            <div className="flex items-center justify-around px-2 pt-2 pb-1.5">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id
                const Icon = tab.icon

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="flex flex-col items-center justify-center gap-0.5 py-1 px-4 min-w-[64px] transition-all"
                  >
                    <div className={`p-1.5 rounded-xl transition-all ${isActive ? 'bg-white/20' : ''}`}>
                      <Icon
                        className={`h-5 w-5 transition-colors ${
                          isActive ? 'text-white' : 'text-blue-300'
                        }`}
                        fill={isActive ? 'currentColor' : 'none'}
                        strokeWidth={isActive ? 2.5 : 2}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-semibold transition-colors ${
                        isActive ? 'text-white' : 'text-blue-300'
                      }`}
                    >
                      {tab.label}
                    </span>
                    {isActive && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        className="h-0.5 w-5 bg-white rounded-full mt-0.5"
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      />
                    )}
                  </button>
                )
              })}
            </div>
            <div className="h-[env(safe-area-inset-bottom)]" />
          </div>
        </nav>
      </div>
    </div>
  )
}
