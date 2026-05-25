'use client'

import { useState } from 'react'
import InicioTab from '@/components/royals/inicio-tab'
import CalendarioTab from '@/components/royals/calendario-tab'
import RosterTab from '@/components/royals/roster-tab'
import EstadisticasTab from '@/components/royals/estadisticas-tab'
import { ROYALS_LOGO } from '@/lib/store'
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
    <div className="min-h-screen flex flex-col bg-[#0a1628] diamond-pattern">
      <div className="w-full max-w-lg mx-auto flex flex-col min-h-screen relative">
        {/* Header */}
        <header className="sticky top-0 z-40">
          <div className="relative overflow-hidden" style={{ backgroundColor: '#0f1f35' }}>
            {/* Stadium light effect */}
            <div className="absolute inset-0 stadium-light" />
            {/* Decorative top line */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#C9A84C] to-transparent" />
            {/* Shimmer overlay */}
            <div className="absolute inset-0 shimmer-gold opacity-30" />

            <div className="relative flex items-center justify-between py-3 px-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-11 h-11 rounded-full overflow-hidden ring-2 ring-[#C9A84C]/40 bg-[#1d3557] flex items-center justify-center gold-glow">
                    <Image
                      src={ROYALS_LOGO}
                      alt="Royals del Cerro"
                      width={38}
                      height={38}
                      className="w-[38px] h-[38px] rounded-full object-cover"
                    />
                  </div>
                  {/* Crown accent */}
                  <div className="absolute -top-1 -right-1 w-4 h-4 flex items-center justify-center">
                    <span className="text-[10px]">👑</span>
                  </div>
                </div>
                <div>
                  <h1 className="text-base font-black text-white leading-tight tracking-wider">
                    ROYALS
                  </h1>
                  <p className="text-[9px] text-[#C9A84C] leading-none font-semibold tracking-[0.2em] uppercase">
                    del Cerro
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="px-2 py-0.5 rounded-full border border-[#C9A84C]/30 bg-[#C9A84C]/10">
                  <span className="text-[9px] font-bold text-[#C9A84C] tracking-wider">2026</span>
                </div>
                <span className="text-xl opacity-80">⚾</span>
              </div>
            </div>

            {/* Bottom border */}
            <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-3 py-3 pb-24 overflow-y-auto custom-scrollbar">
          <div className="animate-in fade-in duration-500">
            {activeTab === 'inicio' && <InicioTab />}
            {activeTab === 'calendario' && <CalendarioTab />}
            {activeTab === 'roster' && <RosterTab />}
            {activeTab === 'estadisticas' && <EstadisticasTab />}
          </div>
        </main>

        {/* Bottom Tab Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-50">
          <div className="relative">
            {/* Top border glow */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9A84C]/40 to-transparent" />
          </div>
          <div style={{ backgroundColor: '#0c1a2e' }}>
            <div className="max-w-lg mx-auto">
              <div className="flex items-center justify-around px-2 pt-2.5 pb-2">
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.id
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className="flex flex-col items-center justify-center gap-0.5 py-1 px-4 min-w-[64px] transition-all relative group"
                    >
                      <div className={`p-1.5 rounded-xl transition-all duration-300 ${
                        isActive
                          ? 'bg-[#C9A84C]/20 shadow-[0_0_15px_rgba(201,168,76,0.15)]'
                          : 'group-hover:bg-white/5'
                      }`}>
                        <Icon className={`h-4 w-4 transition-all duration-300 ${
                          isActive ? 'text-[#C9A84C]' : 'text-white/40 group-hover:text-white/60'
                        }`} />
                      </div>
                      <span className={`text-[10px] font-semibold transition-all duration-300 ${
                        isActive ? 'text-[#C9A84C]' : 'text-white/40 group-hover:text-white/60'
                      }`}>
                        {tab.label}
                      </span>
                      {isActive && (
                        <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-5 h-[2px] rounded-full bg-gradient-to-r from-[#C9A84C] to-[#E8D48B]" />
                      )}
                    </button>
                  )
                })}
              </div>
              {/* Safe area padding for mobile */}
              <div className="h-[env(safe-area-inset-bottom)]" />
            </div>
          </div>
        </nav>
      </div>
    </div>
  )
}
