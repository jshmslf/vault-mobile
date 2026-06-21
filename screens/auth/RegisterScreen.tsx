import React, { useMemo, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useThemeStore } from '../../src/store/useThemeStore';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../src/navigation/types';
import { useNavigation } from '@react-navigation/native';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function RegisterScreen() {
  const Colors   = useThemeStore(s => s.colors);
  const styles   = useMemo(() => makeStyles(Colors), [Colors]);

  const [form, setForm] = useState({
    email:          '',
    username:       '',
    firstName:      '',
    middleName:     '',
    surname:        '',
    masterPassword: '',
    confirmPassword:'',
  });

  const [show, setShow] = useState({
    masterPassword:  false,
    confirmPassword: false,
  });

  function update(field: keyof typeof form, value: string) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  const navigation = useNavigation<Nav>();

  function handleRegister() {
    if (!form.email || !form.username || !form.firstName || !form.surname) {
      Toast.show({ type: 'error', text1: 'Missing fields', text2: 'Please fill in all required fields.' });
      return;
    }

    if (form.masterPassword.length < 8) {
      Toast.show({ type: 'error', text1: 'Weak password', text2: 'Password must be at least 8 characters.' });
      return;
    }

    if (!/[A-Z]/.test(form.masterPassword)) {
      Toast.show({ type: 'error', text1: 'Weak password', text2: 'Password must contain at least 1 uppercase letter.' });
      return;
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(form.masterPassword)) {
      Toast.show({ type: 'error', text1: 'Weak password', text2: 'Password must contain at least 1 special character.' });
      return;
    }

    if (form.masterPassword !== form.confirmPassword) {
      Toast.show({ type: 'error', text1: 'Password mismatch', text2: 'Passwords do not match.' });
      return;
    }

    navigation.navigate('SetupPIN', {
      formData: {
        email:          form.email.trim(),
        username:       form.username.trim(),
        firstName:      form.firstName.trim(),
        middleName:     form.middleName.trim() || undefined,
        surname:        form.surname.trim(),
        masterPassword: form.masterPassword,
      },
    });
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
          <Text style={styles.title}>Create your Vault</Text>
          <Text style={styles.subtitle}>Your passwords, secured forever.</Text>
        </View>

        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.textMuted} />
          <Text style={styles.backText}>Back to Login</Text>
        </TouchableOpacity>

        {/* form */}
        <View style={styles.form}>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor={Colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              value={form.email}
              onChangeText={v => update('email', v)}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Username <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="username"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              value={form.username}
              onChangeText={v => update('username', v)}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={styles.label}>First Name <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="John"
                placeholderTextColor={Colors.textMuted}
                value={form.firstName}
                onChangeText={v => update('firstName', v)}
              />
            </View>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={styles.label}>Middle Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Optional"
                placeholderTextColor={Colors.textMuted}
                value={form.middleName}
                onChangeText={v => update('middleName', v)}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Surname <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              placeholder="Doe"
              placeholderTextColor={Colors.textMuted}
              value={form.surname}
              onChangeText={v => update('surname', v)}
            />
          </View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Security</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password <Text style={styles.required}>*</Text></Text>
            <Text style={styles.hint}>Min 8 chars, 1 uppercase, 1 special character</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0, borderRadius: 0 }]}
                placeholder="Enter password"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!show.masterPassword}
                underlineColorAndroid="transparent"
                value={form.masterPassword}
                onChangeText={v => update('masterPassword', v)}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShow(s => ({ ...s, masterPassword: !s.masterPassword }))}
              >
                <Ionicons
                  name={show.masterPassword ? 'eye-off' : 'eye'}
                  size={18}
                  color={Colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Confirm Password <Text style={styles.required}>*</Text></Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0, borderRadius: 0 }]}
                placeholder="Repeat password"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!show.confirmPassword}
                underlineColorAndroid="transparent"
                value={form.confirmPassword}
                onChangeText={v => update('confirmPassword', v)}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShow(s => ({ ...s, confirmPassword: !s.confirmPassword }))}
              >
                <Ionicons
                  name={show.confirmPassword ? 'eye-off' : 'eye'}
                  size={18}
                  color={Colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.btn}
            onPress={handleRegister}
            activeOpacity={0.8}
          >
            <Text style={styles.btnText}>Create Vault Account</Text>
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
      paddingTop: 60,
      paddingBottom: 40,
    },
    header: {
      alignItems: 'center',
      marginBottom: 32,
    },
    backBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 24,
    },
    backText: {
      fontSize: 13,
      fontFamily: Fonts.body,
      color: C.textMuted,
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
      marginBottom: 14,
    },
    label: {
      fontSize: 13,
      fontFamily: Fonts.label,
      color: C.textSub,
      marginBottom: 6,
    },
    required: {
      color: C.danger,
    },
    hint: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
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
    row: {
      flexDirection: 'row',
      gap: 10,
    },
    divider: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginVertical: 16,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: C.border,
    },
    dividerText: {
      fontSize: 11,
      fontFamily: Fonts.labelMedium,
      color: C.textMuted,
      letterSpacing: 1,
      textTransform: 'uppercase',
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
  });
}
