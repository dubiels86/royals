'use client'

import { useAppStore, type TabId } from '@/lib/store'
import { useAuth } from '@/lib/auth-context'
import {
  Trophy, Calendar, Users, CircleUser, BarChart3, Settings,
  Menu, X, LogOut, LogIn, Shield, ChevronRight, Moon, Sun, Download, BookOpen
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import { useEffect, useState, useSyncExternalStore } from 'react'

const MENU_ITEMS: { id: TabId; label: string; icon: typeof Trophy; requiresAdmin?: boolean }[] = [
  { id: 'liga', label: 'Liga', icon: Trophy },
  { id: 'calendario', label: 'Calendario', icon: Calendar },
  { id: 'equipos', label: 'Equipos', icon: Users },
  { id: 'jugadores', label: 'Jugadores', icon: CircleUser },
  { id: 'estadisticas', label: 'Estadísticas', icon: BarChart3 },
  { id: 'ajustes', label: 'Ajustes', icon: Settings, requiresAdmin: true },
  { id: 'manual', label: 'Manual', icon: BookOpen },
]

export default function AppHeader() {
  const { activeTab, setActiveTab, sidebarOpen, setSidebarOpen } = useAppStore()
  const { isAdmin, isSuperAdmin, isAuthenticated, userName, userImage, userRole, userTeamId, login, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  // Close sidebar on outside click
  useEffect(() => {
    const handleClick = () => {
      if (sidebarOpen) setSidebarOpen(false)
    }
    if (sidebarOpen) {
      document.addEventListener('click', handleClick)
      return () => document.removeEventListener('click', handleClick)
    }
  }, [sidebarOpen, setSidebarOpen])

  const currentTab = MENU_ITEMS.find(item => item.id === activeTab)
  const visibleMenuItems = MENU_ITEMS.filter(item => !item.requiresAdmin || isAdmin)

  return (
    <>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center justify-between py-3 px-4">
          {/* Hamburger menu button */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              setSidebarOpen(!sidebarOpen)
            }}
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <Menu className="h-5 w-5 text-gray-600 dark:text-gray-300" />
          </button>

          {/* Title */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center estrellas-icon-glow">
              <span className="text-sm estrellas-ball">⚾</span>
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-tight estrellas-title">Estrellas de la Capital</h1>
              <p className="text-[10px] text-muted-foreground leading-none font-medium">2026 • Mayo - Julio</p>
            </div>
          </div>

          {/* Right side: theme toggle + auth */}
          <div className="flex items-center gap-1.5">
            {/* Dark mode toggle */}
            {mounted && (
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-gray-500" />
                )}
              </button>
            )}

            {/* Auth button */}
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
                className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
                title="Iniciar sesión"
              >
                <LogIn className="h-3.5 w-3.5 text-gray-600 dark:text-gray-300" />
                <span className="text-[11px] font-medium text-gray-600 dark:text-gray-300">Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-black/40"
              onClick={() => setSidebarOpen(false)}
            />

            {/* Sidebar */}
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="fixed top-0 left-0 bottom-0 z-50 w-72 bg-white dark:bg-gray-900 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sidebar header */}
              <div className="p-4 border-b border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-500 flex items-center justify-center estrellas-icon-glow">
                      <span className="text-lg estrellas-ball">⚾</span>
                    </div>
                    <div>
                      <h2 className="font-extrabold text-sm estrellas-sidebar-title">Estrellas de la Capital</h2>
                      <p className="text-[10px] text-muted-foreground font-medium">2026 • Mayo - Julio</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    <X className="h-4 w-4 dark:text-gray-300" />
                  </button>
                </div>
              </div>

              {/* User info section */}
              {isAuthenticated && (
                <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
                  <div className="flex items-center gap-3">
                    {userImage ? (
                      <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-green-400">
                        <Image src={userImage} alt={userName || ''} width={40} height={40} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center ring-2 ring-green-400">
                        <span className="text-sm font-bold text-white">{userName?.charAt(0) || 'A'}</span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{userName}</p>
                      <div className="flex items-center gap-1.5">
                        {isSuperAdmin ? (
                          <div className="flex items-center gap-1 px-1.5 py-0.5 bg-green-50 dark:bg-green-900/40 rounded-full">
                            <Shield className="h-3 w-3 text-green-600 dark:text-green-400" />
                            <span className="text-[10px] font-medium text-green-700 dark:text-green-300">Super Admin</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/40 rounded-full">
                            <Users className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                            <span className="text-[10px] font-medium text-blue-700 dark:text-blue-300">Admin Equipo</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation items */}
              <nav className="p-2">
                {visibleMenuItems.map((item) => {
                  const isActive = activeTab === item.id
                  const Icon = item.icon

                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all mb-0.5 ${
                        isActive
                          ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      <div className={`p-1.5 rounded-lg ${isActive ? 'bg-green-100 dark:bg-green-800/50' : 'bg-gray-100 dark:bg-gray-800'}`}>
                        <Icon
                          className={`h-4 w-4 ${isActive ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}
                          fill={isActive ? 'currentColor' : 'none'}
                          strokeWidth={isActive ? 2.5 : 2}
                        />
                      </div>
                      <span className={`flex-1 text-left text-sm font-medium ${isActive ? 'text-green-700 dark:text-green-400' : 'text-gray-600 dark:text-gray-300'}`}>
                        {item.label}
                      </span>
                      {isActive && (
                        <ChevronRight className="h-4 w-4 text-green-500 dark:text-green-400" />
                      )}
                      {item.requiresAdmin && !isActive && (
                        <Shield className="h-3 w-3 text-gray-400 dark:text-gray-500" />
                      )}
                    </button>
                  )
                })}
              </nav>

              {/* Download project - super admin only */}
              {isSuperAdmin && (
                <div className="p-2 mt-2 border-t border-gray-100 dark:border-gray-800">
                  <a
                    href="/api/download"
                    download
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <div className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-800">
                      <Download className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                    </div>
                    <span className="flex-1 text-left text-sm font-medium">Descargar Proyecto</span>
                  </a>
                </div>
              )}

              {/* Bottom actions */}
              <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
                {isAuthenticated ? (
                  <button
                    onClick={() => {
                      logout()
                      setSidebarOpen(false)
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="text-sm font-medium">Cerrar Sesión</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      login()
                      setSidebarOpen(false)
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-500 text-white hover:bg-green-600 transition-colors"
                  >
                    <LogIn className="h-4 w-4" />
                    <span className="text-sm font-medium">Iniciar Sesión</span>
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
