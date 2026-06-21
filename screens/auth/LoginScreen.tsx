import React, { useMemo, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useUserStore } from '../../src/store/useUserStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import { RootStackParamList } from '../../src/navigation/types';
import client from '../../src/api/client';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function LoginScreen() {
  const navigation = useNavigation<Nav>();
  const setUser    = useUserStore(s => s.setUser);
  const Colors     = useThemeStore(s => s.colors);
  const styles     = useMemo(() => makeStyles(Colors), [Colors]);

  const [identifier,      setIdentifier]      = useState('');
  const [masterPassword,  setMasterPassword]  = useState('');
  const [showPassword,    setShowPassword]    = useState(false);
  const [loading,         setLoading]         = useState(false);

  async function handleLogin() {
    if (!identifier || !masterPassword) {
      Toast.show({ type: 'error', text1: 'Missing fields', text2: 'Please enter your email/username and password.' });
      return;
    }

    try {
      setLoading(true);

      const { data } = await client.post('/users/login', {
        identifier,
        masterPassword,
      });

      setUser(data.user);

      Toast.show({
        type: 'success',
        text1: `Welcome back, ${data.user.firstName}!`,
      });

    } catch (err: any) {
      const message = err.response?.data?.error || 'Login failed.';
      Toast.show({ type: 'error', text1: 'Login failed', text2: message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* header */}
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <Ionicons name="shield-checkmark" size={32} color={Colors.accent} />
          </View>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Unlock your Vault</Text>
        </View>

        {/* form */}
        <View style={styles.form}>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email or Username</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com or username"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              value={identifier}
              onChangeText={setIdentifier}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0, borderRadius: 0 }]}
                placeholder="Enter password"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!showPassword}
                underlineColorAndroid="transparent"
                value={masterPassword}
                onChangeText={setMasterPassword}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword(s => !s)}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={18}
                  color={Colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading
              ? <ActivityIndicator color={Colors.white} />
              : <Text style={styles.btnText}>Unlock Vault</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.registerLink}
            onPress={() => navigation.navigate('Register')}
          >
            <Text style={styles.registerText}>
              No account yet?{' '}
              <Text style={styles.registerHighlight}>Create one</Text>
            </Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    container: {
      padding: 24,
      paddingTop: 80,
      paddingBottom: 40,
    },
    header: {
      alignItems: 'center',
      marginBottom: 40,
    },
    logoWrap: {
      width: 64,
      height: 64,
      backgroundColor: C.accentMuted,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
    },
    title: {
      fontSize: 26,
      fontFamily: Fonts.headline,
      color: C.text,
      marginBottom: 6,
    },
    subtitle: {
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    form: {
      gap: 4,
    },
    fieldGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: 13,
      fontFamily: Fonts.label,
      color: C.textSub,
      marginBottom: 6,
    },
    input: {
      backgroundColor: C.bgInput,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.text,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: C.bgInput,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: C.border,
      paddingRight: 12,
      overflow: 'hidden',
    },
    eyeBtn: {
      padding: 4,
    },
    btn: {
      backgroundColor: C.accent,
      borderRadius: 12,
      paddingVertical: 16,
      alignItems: 'center',
      marginTop: 8,
    },
    btnDisabled: {
      opacity: 0.6,
    },
    btnText: {
      fontSize: 15,
      fontFamily: Fonts.bodyMedium,
      color: C.white,
    },
    registerLink: {
      alignItems: 'center',
      marginTop: 20,
    },
    registerText: {
      fontSize: 13,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    registerHighlight: {
      color: C.accentLight,
      fontFamily: Fonts.bodyMedium,
    },
  });
}
