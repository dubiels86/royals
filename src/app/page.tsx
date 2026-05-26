'use client'

import { useState } from 'react'
import InicioTab from '@/components/royals/inicio-tab'
import CalendarioTab from '@/components/royals/calendario-tab'
import RosterTab from '@/components/royals/roster-tab'
import EstadisticasTab from '@/components/royals/estadisticas-tab'
import AdminTab from '@/components/royals/admin-tab'
import LoginDialog from '@/components/royals/login-dialog'
import { ROYALS_LOGO } from '@/lib/store'
import { useAuth } from '@/lib/auth-context'
import Image from 'next/image'
import { Home as HomeIcon, Calendar, Users, BarChart3, Shield, LogOut, Lock } from 'lucide-react'

const TABS = [
  { id: 'inicio' as const, label: 'Inicio', icon: HomeIcon },
  { id: 'calendario' as const, label: 'Calendario', icon: Calendar },
  { id: 'roster' as const, label: 'Roster', icon: Users },
  { id: 'estadisticas' as const, label: 'Estadísticas', icon: BarChart3 },
] as const

type TabId = typeof TABS[number]['id'] | 'admin'

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>('inicio')
  const { isAdmin, isAuthenticated, logout } = useAuth()

  // Build final tabs list based on auth state
  const finalTabs = isAdmin
    ? [...TABS, { id: 'admin' as const, label: 'Admin', icon: Shield }]
    : TABS

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 diamond-pattern">
      <div className="w-full max-w-lg mx-auto flex flex-col min-h-screen relative">
        {/* Header */}
        <header className="sticky top-0 z-40">
          <div className="relative overflow-hidden bg-[#C41E3A]">
            {/* Stadium light effect */}
            <div className="absolute inset-0 stadium-light" />
            {/* Decorative top line */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-white/40 to-transparent" />
            {/* Shimmer overlay */}
            <div className="absolute inset-0 shimmer-gold opacity-40" />

            <div className="relative flex items-center justify-between py-3 px-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-11 h-11 rounded-full overflow-hidden ring-2 ring-white/40 bg-white flex items-center justify-center gold-glow">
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
                  <p className="text-[9px] text-white/70 leading-none font-semibold tracking-[0.2em] uppercase">
                    del Cerro
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="px-2 py-0.5 rounded-full border border-white/30 bg-white/15">
                  <span className="text-[9px] font-bold text-white tracking-wider">2026</span>
                </div>
                {isAdmin ? (
                  <>
                    <button
                      onClick={() => setActiveTab('admin')}
                      className="w-8 h-8 rounded-full flex items-center justify-center bg-white/20 hover:bg-white/30 transition-colors"
                      title="Panel Admin"
                    >
                      <Shield className="h-4 w-4 text-white" />
                    </button>
                    <button
                      onClick={logout}
                      className="w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 transition-colors"
                      title="Cerrar sesión"
                    >
                      <LogOut className="h-3.5 w-3.5 text-white/70" />
                    </button>
                  </>
                ) : (
                  <LoginDialog />
                )}
                <span className="text-xl opacity-80">⚾</span>
              </div>
            </div>

            {/* Bottom border */}
            <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-3 py-3 pb-24 overflow-y-auto custom-scrollbar">
          <div className="animate-in fade-in duration-500">
            {activeTab === 'inicio' && <InicioTab />}
            {activeTab === 'calendario' && <CalendarioTab />}
            {activeTab === 'roster' && <RosterTab />}
            {activeTab === 'estadisticas' && <EstadisticasTab />}
            {activeTab === 'admin' && <AdminTab />}
          </div>
        </main>

        {/* Bottom Tab Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-50">
          <div className="relative">
            {/* Top border glow */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#C41E3A]/30 to-transparent" />
          </div>
          <div className="bg-white border-t border-slate-200/80">
            <div className="max-w-lg mx-auto">
              <div className="flex items-center justify-around px-2 pt-2.5 pb-2">
                {finalTabs.map((tab) => {
                  const isActive = activeTab === tab.id
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className="flex flex-col items-center justify-center gap-0.5 py-1 px-3 min-w-[56px] transition-all relative group"
                    >
                      <div className={`p-1.5 rounded-xl transition-all duration-300 ${
                        isActive
                          ? tab.id === 'admin'
                            ? 'bg-[#C41E3A] shadow-[0_0_12px_rgba(196,30,58,0.3)]'
                            : 'bg-[#C41E3A]/10 shadow-[0_0_12px_rgba(196,30,58,0.1)]'
                          : 'group-hover:bg-slate-100'
                      }`}>
                        <Icon className={`h-4 w-4 transition-all duration-300 ${
                          isActive
                            ? tab.id === 'admin' ? 'text-white' : 'text-[#C41E3A]'
                            : tab.id === 'admin' ? 'text-amber-500 group-hover:text-amber-600' : 'text-slate-400 group-hover:text-slate-500'
                        }`} />
                      </div>
                      <span className={`text-[10px] font-semibold transition-all duration-300 ${
                        isActive
                          ? tab.id === 'admin' ? 'text-[#C41E3A]' : 'text-[#C41E3A]'
                          : tab.id === 'admin' ? 'text-amber-500/60 group-hover:text-amber-500' : 'text-slate-400 group-hover:text-slate-500'
                      }`}>
                        {tab.label}
                      </span>
                      {isActive && (
                        <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-5 h-[2px] rounded-full bg-gradient-to-r from-[#C41E3A] to-[#FF6B7A]" />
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
