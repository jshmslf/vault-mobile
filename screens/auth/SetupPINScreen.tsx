import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useUserStore } from '../../src/store/useUserStore';
import { useMPINStore } from '../../src/store/useMPINStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import { RootStackParamList } from '../../src/navigation/types';
import client from '../../src/api/client';

type Nav   = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'SetupPIN'>;

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['',  '0', 'del'],
];

export default function SetupPINScreen() {
  const navigation  = useNavigation<Nav>();
  const route       = useRoute<Route>();
  const { formData } = route.params;

  const setUser     = useUserStore(s => s.setUser);
  const { setMPIN } = useMPINStore();
  const Colors      = useThemeStore(s => s.colors);
  const styles      = useMemo(() => makeStyles(Colors), [Colors]);

  const [step,     setStep]     = useState<'enter' | 'confirm'>('enter');
  const [input,    setInput]    = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error,    setError]    = useState(false);
  const [loading,  setLoading]  = useState(false);

  const shakeAnim = useRef(new Animated.Value(0)).current;

  function triggerShake(onDone?: () => void) {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12,  duration: 70, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 70, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8,   duration: 70, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,   duration: 70, useNativeDriver: true }),
    ]).start(() => {
      setTimeout(() => {
        setError(false);
        setInput('');
        onDone?.();
      }, 120);
    });
  }

  useEffect(() => {
    if (input.length < 4 || loading) return;

    if (step === 'enter') {
      setFirstPin(input);
      setInput('');
      setStep('confirm');
      return;
    }

    // confirm step — check match then register
    if (input !== firstPin) {
      setError(true);
      triggerShake(() => {
        setFirstPin('');
        setStep('enter');
      });
      Toast.show({ type: 'error', text1: 'PINs do not match', text2: 'Please try again' });
      return;
    }

    // PINs match — fire registration
    const pin = firstPin;
    setLoading(true);
    client.post('/users/register', { ...formData, appPin: pin })
      .then(async ({ data }) => {
        await setMPIN(pin);
        setUser(data.user);
        Toast.show({ type: 'success', text1: 'Welcome to Vault!', text2: `Account created for @${data.user.username}` });
      })
      .catch((err: any) => {
        const msg = err?.response?.data?.error || 'Registration failed. Please try again.';
        Toast.show({ type: 'error', text1: 'Registration failed', text2: msg });
        setInput('');
        setFirstPin('');
        setStep('enter');
      })
      .finally(() => setLoading(false));
  }, [input]);

  function handleKey(key: string) {
    if (loading) return;
    if (key === 'del') {
      setInput(p => p.slice(0, -1));
    } else if (input.length < 4) {
      setInput(p => p + key);
    }
  }

  const title    = step === 'enter' ? 'Create your App PIN'   : 'Confirm your App PIN';
  const subtitle = step === 'enter' ? 'Enter a 4-digit PIN'   : 'Re-enter your PIN to confirm';

  return (
    <View style={styles.container}>

      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
        <Ionicons name="arrow-back" size={22} color={Colors.textMuted} />
      </TouchableOpacity>

      <View style={styles.brandArea}>
        <View style={styles.lockWrap}>
          <Ionicons name="keypad" size={36} color={Colors.accentLight} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={Colors.accentLight} style={{ marginBottom: 46 }} />
      ) : (
        <Animated.View style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}>
          {[0, 1, 2, 3].map(i => (
            <View
              key={i}
              style={[
                styles.dot,
                i < input.length && (error ? styles.dotError : styles.dotFilled),
              ]}
            />
          ))}
        </Animated.View>
      )}

      <Text style={[styles.errorText, !error && { opacity: 0 }]}>
        PINs do not match. Try again.
      </Text>

      <View style={[styles.numpad, loading && { opacity: 0.4 }]}>
        {ROWS.map((row, ri) => (
          <View key={ri} style={styles.numRow}>
            {row.map((key, ki) => {
              if (key === '') return <View key={ki} style={styles.keyPlaceholder} />;
              if (key === 'del') {
                return (
                  <TouchableOpacity
                    key={ki}
                    style={styles.key}
                    onPress={() => handleKey('del')}
                    disabled={loading}
                    activeOpacity={0.6}
                  >
                    <Ionicons name="backspace-outline" size={26} color={Colors.textMuted} />
                  </TouchableOpacity>
                );
              }
              return (
                <TouchableOpacity
                  key={ki}
                  style={styles.key}
                  onPress={() => handleKey(key)}
                  disabled={loading}
                  activeOpacity={0.6}
                >
                  <Text style={styles.keyText}>{key}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>

    </View>
  );
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: C.bg,
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: 40,
    },
    backBtn: {
      position: 'absolute',
      top: 56,
      left: 24,
      padding: 8,
    },
    brandArea: {
      alignItems: 'center',
      marginBottom: 52,
      gap: 10,
    },
    lockWrap: {
      width: 80,
      height: 80,
      borderRadius: 24,
      backgroundColor: C.accentMuted,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
      borderWidth: 1,
      borderColor: C.accent + '50',
    },
    title: {
      fontSize: 24,
      fontFamily: Fonts.headline,
      color: C.text,
    },
    subtitle: {
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    dotsRow: {
      flexDirection: 'row',
      gap: 20,
      marginBottom: 10,
    },
    dot: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: C.accentLight,
      backgroundColor: 'transparent',
    },
    dotFilled: {
      backgroundColor: C.accentLight,
      borderColor:     C.accentLight,
    },
    dotError: {
      backgroundColor: C.danger,
      borderColor:     C.danger,
    },
    errorText: {
      fontSize: 13,
      fontFamily: Fonts.body,
      color: C.danger,
      height: 20,
      marginBottom: 36,
    },
    numpad: {
      gap: 14,
    },
    numRow: {
      flexDirection: 'row',
      gap: 16,
    },
    key: {
      width: 72,
      height: 72,
      borderRadius: 18,
      backgroundColor: C.bgCard,
      borderWidth: 1,
      borderColor: C.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    keyPlaceholder: {
      width: 72,
      height: 72,
    },
    keyText: {
      fontSize: 26,
      fontFamily: Fonts.headline,
      color: C.text,
    },
  });
}
