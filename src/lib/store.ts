import { create } from 'zustand'

export type TabId = 'inicio' | 'calendario' | 'roster' | 'estadisticas'

interface AppState {
  activeTab: TabId
  selectedRound: number | null

  setActiveTab: (tab: TabId) => void
  setSelectedRound: (round: number | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  activeTab: 'inicio',
  selectedRound: null,

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedRound: (round) => set({ selectedRound: round }),
}))

// Royals del Cerro team ID from Supabase
export const ROYALS_TEAM_ID = 'aa4217e8-558a-43ce-9a90-d01c29ccc925'
export const ROYALS_COLOR = '#1d3557'
export const ROYALS_LOGO = 'https://ckxglwyvugjgzmfxyhxv.supabase.co/storage/v1/object/public/images/teams/aa4217e8-558a-43ce-9a90-d01c29ccc925/logo.jpg'
// Royals play in Group B
export const ROYALS_LEAGUE_ID = '15c62623-52fd-4b3a-ac6e-fada3d200965'
