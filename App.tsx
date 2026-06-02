import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import RootNavigator from './src/navigation/RootNavigator';
import Toast from 'react-native-toast-message';
import { toastConfig } from './src/components/ToastConfig';
import { useUserStore } from './src/store/useUserStore';
import { useMPINStore } from './src/store/useMPINStore';
import { useThemeStore } from './src/store/useThemeStore';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator, LogBox } from 'react-native';

LogBox.ignoreLogs(['props.pointerEvents is deprecated']);
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Geist_400Regular, Geist_500Medium } from '@expo-google-fonts/geist';

export default function App() {
  const loadUser = useUserStore(s => s.loadUser);
  const { isDark, colors } = useThemeStore();
  const [ready, setReady] = useState(false);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Geist_400Regular,
    Geist_500Medium,
  });

  useEffect(() => {
    Promise.all([
      loadUser(),
      useMPINStore.getState().loadMPIN(),
      useThemeStore.getState().loadTheme(),
    ]).finally(() => setReady(true));
  }, []);

  if (!ready || !fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
      <Toast config={toastConfig} topOffset={16} />
    </NavigationContainer>
  );
}
