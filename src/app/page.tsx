'use client'

import { useState } from 'react'

const TABS = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'calendario', label: 'Calendario' },
  { id: 'roster', label: 'Roster' },
  { id: 'estadisticas', label: 'Estadísticas' },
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
                <span className="text-lg">👑</span>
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
            <span className="text-2xl">⚾</span>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-3 py-3 pb-20 overflow-y-auto">
          <div className="space-y-4">
            {activeTab === 'inicio' && (
              <div className="text-center py-8">
                <h2 className="text-2xl font-black" style={{ color: '#1d3557' }}>ROYALS DEL CERRO</h2>
                <p className="text-sm text-muted-foreground mt-2">Cargando datos del equipo...</p>
              </div>
            )}
            {activeTab === 'calendario' && (
              <div className="text-center py-8">
                <h2 className="text-lg font-bold" style={{ color: '#1d3557' }}>Calendario</h2>
                <p className="text-sm text-muted-foreground mt-2">Cargando partidos...</p>
              </div>
            )}
            {activeTab === 'roster' && (
              <div className="text-center py-8">
                <h2 className="text-lg font-bold" style={{ color: '#1d3557' }}>Roster</h2>
                <p className="text-sm text-muted-foreground mt-2">Cargando jugadores...</p>
              </div>
            )}
            {activeTab === 'estadisticas' && (
              <div className="text-center py-8">
                <h2 className="text-lg font-bold" style={{ color: '#1d3557' }}>Estadísticas</h2>
                <p className="text-sm text-muted-foreground mt-2">Cargando estadísticas...</p>
              </div>
            )}
          </div>
        </main>

        {/* Bottom Tab Bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200/60" style={{ backgroundColor: '#1d3557f8' }}>
          <div className="max-w-lg mx-auto">
            <div className="flex items-center justify-around px-2 pt-2 pb-1.5">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className="flex flex-col items-center justify-center gap-0.5 py-1 px-4 min-w-[64px] transition-all"
                  >
                    <div className={`p-1.5 rounded-xl transition-all ${isActive ? 'bg-white/20' : ''}`}>
                      <span className={`text-sm ${isActive ? 'opacity-100' : 'opacity-60'}`}>●</span>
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
