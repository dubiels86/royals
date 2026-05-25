'use client'

import { useState } from 'react'
import InicioTab from '@/components/royals/inicio-tab'
import CalendarioTab from '@/components/royals/calendario-tab'
import RosterTab from '@/components/royals/roster-tab'
import EstadisticasTab from '@/components/royals/estadisticas-tab'
import { ROYALS_COLOR, ROYALS_LOGO } from '@/lib/store'
import Image from 'next/image'
import { Home as HomeIcon, Calendar, Users, BarChart3 } from 'lucide-react'

const TABS = [
  { id: 'inicio' as const, label: 'Inicio', icon: HomeIcon },
  { id: 'calendario' as const, label: 'Calendario', icon: Calendar },
  { id: 'roster' as const, label: 'Roster', icon: Users },
  { id: 'estadisticas' as const, label: 'Estadísticas', icon: BarChart3 },
] as const

type TabId = typeof TABS[number]['id']

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>('inicio')

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <div className="w-full max-w-lg mx-auto flex flex-col min-h-screen relative">
        {/* Header */}
        <header className="sticky top-0 z-40 backdrop-blur-md border-b border-slate-200/60" style={{ backgroundColor: '#1d3557f5' }}>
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
                  Estrellas de la Capital &bull; 2026
                </p>
              </div>
            </div>
            <span className="text-2xl">⚾</span>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-3 py-3 pb-20 overflow-y-auto">
          {activeTab === 'inicio' && <InicioTab />}
          {activeTab === 'calendario' && <CalendarioTab />}
          {activeTab === 'roster' && <RosterTab />}
          {activeTab === 'estadisticas' && <EstadisticasTab />}
        </main>

        {/* Bottom Tab Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200/60" style={{ backgroundColor: '#1d3557f8' }}>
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
                      <Icon className={`h-4 w-4 transition-colors ${isActive ? 'text-white' : 'text-blue-300/70'}`} />
                    </div>
                    <span
                      className={`text-[10px] font-semibold transition-colors ${
                        isActive ? 'text-white' : 'text-blue-300'
                      }`}
                    >
                      {tab.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </nav>
      </div>
    </div>
  )
}
