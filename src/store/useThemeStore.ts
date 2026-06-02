import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { darkColors, lightColors, ColorPalette } from '../constants/colors';

const THEME_KEY = 'vault_theme';

interface ThemeStore {
  isDark: boolean;
  colors: ColorPalette;
  loadTheme: () => Promise<void>;
  toggleTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  isDark: true,
  colors: darkColors,

  loadTheme: async () => {
    const stored = await AsyncStorage.getItem(THEME_KEY);
    const isDark = stored !== 'light';
    set({ isDark, colors: isDark ? darkColors : lightColors });
  },

  toggleTheme: async () => {
    const isDark = !get().isDark;
    await AsyncStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    set({ isDark, colors: isDark ? darkColors : lightColors });
  },
}));
