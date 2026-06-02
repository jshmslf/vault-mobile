export interface ColorPalette {
  bg:          string;
  bgCard:      string;
  bgInput:     string;
  accent:      string;
  accentLight: string;
  accentMuted: string;
  text:        string;
  textMuted:   string;
  textSub:     string;
  border:      string;
  success:     string;
  warning:     string;
  danger:      string;
  white:       string;
}

export const darkColors: ColorPalette = {
  bg:          '#0d0d14',
  bgCard:      '#161624',
  bgInput:     '#1e1e2e',
  accent:      '#6c5ce7',
  accentLight: '#9d8fff',
  accentMuted: '#2a1e4a',
  text:        '#e8e4ff',
  textMuted:   '#6b6890',
  textSub:     '#b0a8d0',
  border:      'rgba(255,255,255,0.06)',
  success:     '#4ade80',
  warning:     '#f59e0b',
  danger:      '#f87171',
  white:       '#ffffff',
};

export const lightColors: ColorPalette = {
  bg:          '#f4f3ff',
  bgCard:      '#ffffff',
  bgInput:     '#eeedf8',
  accent:      '#6c5ce7',
  accentLight: '#6c5ce7',
  accentMuted: '#ede9ff',
  text:        '#1a1824',
  textMuted:   '#8580a0',
  textSub:     '#4a4668',
  border:      'rgba(0,0,0,0.08)',
  success:     '#16a34a',
  warning:     '#d97706',
  danger:      '#ef4444',
  white:       '#ffffff',
};

// backward-compat alias — prefer useThemeStore(s => s.colors) in components
export const Colors = darkColors;
