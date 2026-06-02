import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Switch,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useThemeStore } from '../../src/store/useThemeStore';
import { generatePassword } from '../../src/utils/generatePassword';

type StrengthLevel = 'Too Short' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';

interface StrengthResult {
  level: StrengthLevel;
  color: string;
  score: number;
}

function getStrength(password: string, options: {
  uppercase: boolean;
  numbers: boolean;
  symbols: boolean;
}, danger: string, warning: string, success: string): StrengthResult {
  if (password.length < 6) return { level: 'Too Short', color: danger,  score: 0 };
  if (password.length < 8) return { level: 'Weak',      color: danger,  score: 1 };

  let score = 0;
  if (password.length >= 12)  score++;
  if (password.length >= 16)  score++;
  if (options.uppercase)       score++;
  if (options.numbers)         score++;
  if (options.symbols)         score++;

  if (score <= 1) return { level: 'Weak',        color: danger,  score: 1 };
  if (score === 2) return { level: 'Fair',        color: warning, score: 2 };
  if (score === 3) return { level: 'Strong',      color: '#a3e635', score: 3 };
  return              { level: 'Very Strong',  color: success, score: 4 };
}

function ToggleRow({
  label, sublabel, value, onChange, Colors, styles,
}: {
  label: string;
  sublabel: string;
  value: boolean;
  onChange: (v: boolean) => void;
  Colors: ColorPalette;
  styles: ReturnType<typeof makeToggleStyles>;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.info}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.sublabel}>{sublabel}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: Colors.bgInput, true: Colors.accent }}
        thumbColor={Colors.white}
      />
    </View>
  );
}

export default function GeneratorScreen() {
  const Colors = useThemeStore(s => s.colors);
  const styles = useMemo(() => makeStyles(Colors), [Colors]);
  const toggleStyles = useMemo(() => makeToggleStyles(Colors), [Colors]);

  const [options, setOptions] = useState({
    length:      16,
    uppercase:   true,
    numbers:     true,
    symbols:     true,
    noAmbiguous: false,
  });

  const [password, setPassword] = useState<string>(() =>
    generatePassword({ length: 16, uppercase: true, numbers: true, symbols: true, noAmbiguous: false })
  );

  function updateOption<K extends keyof typeof options>(key: K, value: typeof options[K]) {
    const newOptions = { ...options, [key]: value };
    setOptions(newOptions);
    setPassword(generatePassword(newOptions));
  }

  function regenerate() {
    setPassword(generatePassword(options));
  }

  async function copyPassword() {
    await Clipboard.setStringAsync(password);
    Toast.show({
      type: 'success',
      text1: 'Password copied!',
      text2: 'Paste it wherever you need it',
    });
  }

  const strength = getStrength(password, options, Colors.danger, Colors.warning, Colors.success);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      <View style={styles.header}>
        <Text style={styles.title}>Generator</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        <View style={styles.outputCard}>
          <Text style={styles.outputLabel}>Generated Password</Text>
          <Text style={styles.outputPassword} selectable>
            {password}
          </Text>

          <View style={styles.strengthWrap}>
            <View style={styles.strengthBar}>
              {[0, 1, 2, 3].map(i => (
                <View
                  key={i}
                  style={[
                    styles.strengthSeg,
                    { backgroundColor: i < strength.score ? strength.color : Colors.bgInput },
                  ]}
                />
              ))}
            </View>
            <Text style={[styles.strengthLabel, { color: strength.color }]}>
              {strength.level}
            </Text>
          </View>

          <View style={styles.outputActions}>
            <TouchableOpacity style={styles.regenBtn} onPress={regenerate}>
              <Ionicons name="refresh" size={16} color={Colors.accentLight} />
              <Text style={styles.regenBtnText}>Regenerate</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.copyBtn} onPress={copyPassword}>
              <Ionicons name="copy-outline" size={16} color={Colors.white} />
              <Text style={styles.copyBtnText}>Copy</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.settingCard}>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Length</Text>
            <View style={styles.lengthBadge}>
              <Text style={styles.lengthValue}>{options.length}</Text>
            </View>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={8}
            maximumValue={32}
            step={1}
            value={options.length}
            onValueChange={v => updateOption('length', Math.round(v))}
            minimumTrackTintColor={Colors.accent}
            maximumTrackTintColor={Colors.bgInput}
            thumbTintColor={Colors.accentLight}
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderMin}>8</Text>
            <Text style={styles.sliderMax}>32</Text>
          </View>
        </View>

        <View style={styles.settingCard}>
          <Text style={styles.sectionTitle}>Character Types</Text>

          <ToggleRow label="Uppercase Letters" sublabel="A B C D E F..." value={options.uppercase} onChange={v => updateOption('uppercase', v)} Colors={Colors} styles={toggleStyles} />
          <View style={styles.separator} />
          <ToggleRow label="Numbers" sublabel="0 1 2 3 4 5..." value={options.numbers} onChange={v => updateOption('numbers', v)} Colors={Colors} styles={toggleStyles} />
          <View style={styles.separator} />
          <ToggleRow label="Symbols" sublabel="! @ # $ % ^ & *..." value={options.symbols} onChange={v => updateOption('symbols', v)} Colors={Colors} styles={toggleStyles} />
          <View style={styles.separator} />
          <ToggleRow label="Avoid Ambiguous" sublabel="Excludes l, 1, I, O, 0" value={options.noAmbiguous} onChange={v => updateOption('noAmbiguous', v)} Colors={Colors} styles={toggleStyles} />
        </View>

        <View style={styles.tipsCard}>
          <Ionicons name="shield-checkmark-outline" size={16} color={Colors.accentLight} />
          <Text style={styles.tipsText}>
            Use at least 16 characters with uppercase, numbers, and symbols for maximum security.
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function makeToggleStyles(C: ColorPalette) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 10,
    },
    info: {
      flex: 1,
      gap: 2,
    },
    label: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    sublabel: {
      fontSize: 11,
      color: C.textMuted,
      fontFamily: 'monospace',
    },
  });
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    header: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 12,
    },
    title: {
      fontSize: 24,
      fontFamily: Fonts.headline,
      color: C.text,
    },
    content: {
      padding: 20,
      paddingBottom: 48,
      gap: 14,
    },
    outputCard: {
      backgroundColor: C.bgCard,
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: C.accent + '40',
      gap: 14,
    },
    outputLabel: {
      fontSize: 11,
      fontFamily: Fonts.label,
      color: C.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    outputPassword: {
      fontSize: 18,
      fontFamily: 'monospace',
      color: C.accentLight,
      letterSpacing: 1.5,
      lineHeight: 28,
    },
    strengthWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    strengthBar: {
      flex: 1,
      flexDirection: 'row',
      gap: 4,
    },
    strengthSeg: {
      flex: 1,
      height: 4,
      borderRadius: 2,
    },
    strengthLabel: {
      fontSize: 12,
      fontFamily: Fonts.labelMedium,
      minWidth: 72,
      textAlign: 'right',
    },
    outputActions: {
      flexDirection: 'row',
      gap: 10,
    },
    regenBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: C.accent + '50',
      backgroundColor: C.accentMuted,
    },
    regenBtnText: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
    },
    copyBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 12,
      borderRadius: 10,
      backgroundColor: C.accent,
    },
    copyBtnText: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.white,
    },
    settingCard: {
      backgroundColor: C.bgCard,
      borderRadius: 16,
      padding: 18,
      borderWidth: 1,
      borderColor: C.border,
      gap: 4,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    settingLabel: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    lengthBadge: {
      backgroundColor: C.accentMuted,
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: C.accent + '50',
    },
    lengthValue: {
      fontSize: 14,
      fontFamily: 'monospace',
      color: C.accentLight,
    },
    slider: {
      width: '100%',
      height: 36,
    },
    sliderLabels: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: -4,
    },
    sliderMin: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    sliderMax: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    sectionTitle: {
      fontSize: 11,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 4,
    },
    separator: {
      height: 1,
      backgroundColor: C.border,
    },
    tipsCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      backgroundColor: C.accentMuted,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: C.accent + '30',
    },
    tipsText: {
      flex: 1,
      fontSize: 12,
      fontFamily: Fonts.body,
      color: C.textSub,
      lineHeight: 18,
    },
  });
}
