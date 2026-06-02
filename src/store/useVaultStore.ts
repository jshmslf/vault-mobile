import { create } from 'zustand';

interface VaultStore {
  overdueCount: number;
  setOverdueCount: (n: number) => void;
}

export const useVaultStore = create<VaultStore>(set => ({
  overdueCount: 0,
  setOverdueCount: n => set({ overdueCount: n }),
}));
