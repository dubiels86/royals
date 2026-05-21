import { create } from 'zustand'

export type TabId = 'liga' | 'calendario' | 'equipos' | 'jugadores' | 'estadisticas'

interface AppState {
  activeTab: TabId
  selectedTeamId: string | null
  selectedPlayerId: string | null
  selectedRound: number | null
  selectedGroup: string | null // 'grupo-a' or 'grupo-b' league id

  setActiveTab: (tab: TabId) => void
  setSelectedTeamId: (id: string | null) => void
  setSelectedPlayerId: (id: string | null) => void
  setSelectedRound: (round: number | null) => void
  setSelectedGroup: (groupId: string | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  activeTab: 'liga',
  selectedTeamId: null,
  selectedPlayerId: null,
  selectedRound: null,
  selectedGroup: null,

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedTeamId: (id) => set({ selectedTeamId: id }),
  setSelectedPlayerId: (id) => set({ selectedPlayerId: id }),
  setSelectedRound: (round) => set({ selectedRound: round }),
  setSelectedGroup: (groupId) => set({ selectedGroup: groupId }),
}))
