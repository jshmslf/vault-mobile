import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Modal, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ColorPalette } from '../constants/colors';
import { Fonts } from '../constants/typography';
import { useMPINStore } from '../store/useMPINStore';
import { useThemeStore } from '../store/useThemeStore';

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['',  '0', 'del'],
];

interface Props {
  children: React.ReactNode;
}

export default function MPINGate({ children }: Props) {
  const { mpinSet, verifyMPIN } = useMPINStore();
  const Colors = useThemeStore(s => s.colors);
  const styles = useMemo(() => makeStyles(Colors), [Colors]);
  const [input,    setInput]    = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error,    setError]    = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (input.length < 4) return;
    verifyMPIN(input).then(ok => {
      if (ok) {
        setUnlocked(true);
      } else {
        setError(true);
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue: 12,  duration: 70, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -12, duration: 70, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 8,   duration: 70, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 0,   duration: 70, useNativeDriver: true }),
        ]).start(() => {
          setTimeout(() => { setInput(''); setError(false); }, 120);
        });
      }
    });
  }, [input]);

  if (!mpinSet || unlocked) return <>{children}</>;

  return (
    <>
      {children}
      <Modal visible animationType="none" transparent={false} onRequestClose={() => {}}>
        <View style={styles.container}>

          <View style={styles.brandArea}>
            <View style={styles.lockWrap}>
              <Ionicons name="lock-closed" size={36} color={Colors.accentLight} />
            </View>
            <Text style={styles.title}>Vault</Text>
            <Text style={styles.subtitle}>Enter your App PIN to continue</Text>
          </View>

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

          <Text style={[styles.errorText, !error && { opacity: 0 }]}>
            Incorrect PIN. Try again.
          </Text>

          <View style={styles.numpad}>
            {ROWS.map((row, ri) => (
              <View key={ri} style={styles.numRow}>
                {row.map((key, ki) => {
                  if (key === '') return <View key={ki} style={styles.keyPlaceholder} />;
                  if (key === 'del') {
                    return (
                      <TouchableOpacity
                        key={ki}
                        style={styles.key}
                        onPress={() => setInput(p => p.slice(0, -1))}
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
                      onPress={() => { if (input.length < 4) setInput(p => p + key); }}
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
      </Modal>
    </>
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
      fontSize: 28,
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
