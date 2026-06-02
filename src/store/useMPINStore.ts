import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MPIN_KEY = 'vault_mpin';

interface MPINStore {
  mpinSet: boolean;
  loadMPIN: () => Promise<void>;
  setMPIN: (pin: string) => Promise<void>;
  verifyMPIN: (pin: string) => Promise<boolean>;
  clearMPIN: () => Promise<void>;
}

export const useMPINStore = create<MPINStore>(set => ({
  mpinSet: false,

  loadMPIN: async () => {
    const stored = await AsyncStorage.getItem(MPIN_KEY);
    set({ mpinSet: !!stored });
  },

  setMPIN: async (pin: string) => {
    await AsyncStorage.setItem(MPIN_KEY, pin);
    set({ mpinSet: true });
  },

  verifyMPIN: async (pin: string) => {
    const stored = await AsyncStorage.getItem(MPIN_KEY);
    return stored === pin;
  },

  clearMPIN: async () => {
    await AsyncStorage.removeItem(MPIN_KEY);
    set({ mpinSet: false });
  },
}));
