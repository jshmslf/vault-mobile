import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Switch, ActivityIndicator, Modal, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../src/navigation/types';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useUserStore } from '../../src/store/useUserStore';
import { useMPINStore } from '../../src/store/useMPINStore';
import { useThemeStore } from '../../src/store/useThemeStore';

interface SettingRowProps {
  icon:      string;
  iconColor: string;
  label:     string;
  sublabel?: string;
  onPress?:  () => void;
  right?:    React.ReactNode;
  danger?:   boolean;
  styles:    ReturnType<typeof makeStyles>;
  Colors:    ColorPalette;
}

function SettingRow({ icon, iconColor, label, sublabel, onPress, right, danger, styles, Colors }: SettingRowProps) {
  return (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.settingIconWrap, { backgroundColor: iconColor + '22' }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingLabel, danger && { color: Colors.danger }]}>
          {label}
        </Text>
        {sublabel && (
          <Text style={styles.settingSub}>{sublabel}</Text>
        )}
      </View>
      {right ?? (
        onPress && (
          <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
        )
      )}
    </TouchableOpacity>
  );
}

type MPINSetupMode = 'set' | 'confirm' | 'change-old' | 'change-new' | 'change-confirm' | 'remove';

const MPIN_MODE_LABELS: Record<MPINSetupMode, { title: string; sub: string }> = {
  'set':            { title: 'Set App PIN',         sub: 'Choose a 4-digit App PIN' },
  'confirm':        { title: 'Confirm App PIN',      sub: 'Enter your App PIN again to confirm' },
  'change-old':     { title: 'Verify Current',       sub: 'Enter your current App PIN' },
  'change-new':     { title: 'New App PIN',           sub: 'Choose a new 4-digit App PIN' },
  'change-confirm': { title: 'Confirm New App PIN',   sub: 'Enter your new App PIN again' },
  'remove':         { title: 'Remove App PIN',        sub: 'Enter your current App PIN to confirm removal' },
};

const NUMPAD_ROWS = [
  ['1','2','3'],
  ['4','5','6'],
  ['7','8','9'],
  ['', '0','del'],
];

type Nav = NativeStackNavigationProp<SettingsStackParamList>;

export default function SettingsScreen() {
  const navigation  = useNavigation<Nav>();
  const user        = useUserStore(s => s.user);
  const clearUser   = useUserStore(s => s.clearUser);
  const { mpinSet, loadMPIN, setMPIN, verifyMPIN, clearMPIN } = useMPINStore();
  const { isDark, toggleTheme, colors: Colors } = useThemeStore();
  const styles = useMemo(() => makeStyles(Colors), [Colors]);

  useEffect(() => { loadMPIN(); }, []);

  const [notifications,        setNotifications]        = useState(true);
  const [biometrics,           setBiometrics]           = useState(false);
  const [loggingOut,           setLoggingOut]           = useState(false);
  const [confirmLogoutVisible, setConfirmLogoutVisible] = useState(false);

  const [mpinModalVisible, setMPINModalVisible] = useState(false);
  const [mpinMode,         setMPINMode]         = useState<MPINSetupMode>('set');
  const [mpinInput,        setMPINInput]        = useState('');
  const [mpinError,        setMPINError]        = useState('');
  const mpinShake    = useRef(new Animated.Value(0)).current;
  const mpinStashRef = useRef('');

  function triggerMPINError(msg: string) {
    setMPINError(msg);
    setMPINInput('');
    Animated.sequence([
      Animated.timing(mpinShake, { toValue: 10,  duration: 70, useNativeDriver: true }),
      Animated.timing(mpinShake, { toValue: -10, duration: 70, useNativeDriver: true }),
      Animated.timing(mpinShake, { toValue: 8,   duration: 70, useNativeDriver: true }),
      Animated.timing(mpinShake, { toValue: 0,   duration: 70, useNativeDriver: true }),
    ]).start(() => setTimeout(() => setMPINError(''), 150));
  }

  function resetMPINModal() {
    mpinStashRef.current = '';
    setMPINModalVisible(false);
    setMPINInput('');
    setMPINError('');
  }

  function openMPINSetup() {
    mpinStashRef.current = '';
    setMPINInput('');
    setMPINError('');
    setMPINMode(mpinSet ? 'change-old' : 'set');
    setMPINModalVisible(true);
  }

  async function handleMPINDigit(digit: string) {
    if (mpinInput.length >= 4) return;
    const newInput = mpinInput + digit;
    setMPINInput(newInput);
    if (newInput.length < 4) return;

    switch (mpinMode) {
      case 'set':
        mpinStashRef.current = newInput;
        setMPINInput('');
        setMPINMode('confirm');
        break;
      case 'confirm':
        if (newInput === mpinStashRef.current) {
          try {
            await setMPIN(newInput);
            resetMPINModal();
            Toast.show({ type: 'success', text1: 'App PIN set successfully' });
          } catch {
            triggerMPINError('Failed to save PIN');
          }
        } else {
          triggerMPINError("PINs don't match. Try again.");
          setMPINMode('set');
        }
        break;
      case 'change-old':
        if (await verifyMPIN(newInput)) {
          setMPINInput('');
          setMPINMode('change-new');
        } else {
          triggerMPINError('Incorrect App PIN');
        }
        break;
      case 'change-new':
        mpinStashRef.current = newInput;
        setMPINInput('');
        setMPINMode('change-confirm');
        break;
      case 'change-confirm':
        if (newInput === mpinStashRef.current) {
          try {
            await setMPIN(newInput);
            resetMPINModal();
            Toast.show({ type: 'success', text1: 'App PIN changed successfully' });
          } catch {
            triggerMPINError('Failed to save PIN');
          }
        } else {
          triggerMPINError("PINs don't match. Try again.");
          setMPINMode('change-new');
        }
        break;
      case 'remove':
        if (await verifyMPIN(newInput)) {
          await clearMPIN();
          resetMPINModal();
          Toast.show({ type: 'success', text1: 'App PIN removed' });
        } else {
          triggerMPINError('Incorrect App PIN');
        }
        break;
    }
  }

  function handleRemoveMPIN() {
    setMPINInput('');
    setMPINError('');
    setMPINMode('remove');
    setMPINModalVisible(true);
  }

  function getFullName() {
    if (!user) return '';
    const parts = [user.firstName, user.middleName, user.surname].filter(Boolean);
    return parts.join(' ');
  }

  async function doLogout() {
    setConfirmLogoutVisible(false);
    try {
      setLoggingOut(true);
      await clearUser();
      Toast.show({ type: 'success', text1: 'Logged out successfully' });
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to log out' });
    } finally {
      setLoggingOut(false);
    }
  }

  function handleLogout() {
    setConfirmLogoutVisible(true);
  }

  function handleComingSoon(feature: string) {
    Toast.show({
      type: 'info',
      text1: 'Coming soon',
      text2: `${feature} will be available in a future update`,
    });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            {user?.avatarUrl ? null : (
              <Text style={styles.avatarText}>
                {user?.firstName?.[0]}{user?.surname?.[0]}
              </Text>
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{getFullName()}</Text>
            <Text style={styles.profileUsername}>@{user?.username}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
          </View>
          <TouchableOpacity
            style={styles.editProfileBtn}
            onPress={() => handleComingSoon('Edit profile')}
          >
            <Ionicons name="pencil-outline" size={16} color={Colors.accentLight} />
          </TouchableOpacity>
        </View>

        {/* Vault ID */}
        <View style={styles.vaultIdCard}>
          <Text style={styles.vaultIdLabel}>Your Vault ID</Text>
          <Text style={styles.vaultId}>{user?.publicId}</Text>
          <Text style={styles.vaultIdHint}>Share this ID to let others identify your account</Text>
        </View>

        {/* App PIN recommendation */}
        {!mpinSet && (
          <TouchableOpacity style={styles.pinWarningCard} onPress={openMPINSetup} activeOpacity={0.8}>
            <View style={styles.pinWarningIconWrap}>
              <Ionicons name="shield-outline" size={22} color="#F59E0B" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.pinWarningTitle}>Protect your Vault</Text>
              <Text style={styles.pinWarningSub}>Add a 4-digit App PIN for an extra layer of security.</Text>
            </View>
            <View style={styles.pinWarningBtn}>
              <Text style={styles.pinWarningBtnText}>Set Up</Text>
              <Ionicons name="chevron-forward" size={14} color="#F59E0B" />
            </View>
          </TouchableOpacity>
        )}

        {/* Security */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security</Text>
          <View style={styles.settingGroup}>
            <SettingRow
              icon="lock-closed-outline"
              iconColor={Colors.accentLight}
              label="Change Password"
              sublabel="Update your vault password"
              onPress={() => handleComingSoon('Change master password')}
              styles={styles}
              Colors={Colors}
            />
            <View style={styles.rowDivider} />
            <SettingRow
              icon="keypad-outline"
              iconColor={Colors.accentLight}
              label={mpinSet ? 'Change App PIN' : 'Set Up App PIN'}
              sublabel={mpinSet ? 'Update your 4-digit unlock PIN' : 'Add a PIN to protect sensitive screens'}
              onPress={openMPINSetup}
              styles={styles}
              Colors={Colors}
            />
            {mpinSet && (
              <>
                <View style={styles.rowDivider} />
                <SettingRow
                  icon="lock-open-outline"
                  iconColor={Colors.accentLight}
                  label="Remove App PIN"
                  sublabel="Disable PIN protection"
                  onPress={handleRemoveMPIN}
                  danger
                  styles={styles}
                  Colors={Colors}
                />
              </>
            )}
            <View style={styles.rowDivider} />
            <SettingRow
              icon="finger-print-outline"
              iconColor={Colors.accentLight}
              label="Biometric Unlock"
              sublabel="Use fingerprint or Face ID"
              right={
                <Switch
                  value={biometrics}
                  onValueChange={v => {
                    setBiometrics(v);
                    Toast.show({
                      type: 'info',
                      text1: v ? 'Biometrics enabled' : 'Biometrics disabled',
                    });
                  }}
                  trackColor={{ false: Colors.bgInput, true: Colors.accent }}
                  thumbColor={Colors.white}
                />
              }
              styles={styles}
              Colors={Colors}
            />
          </View>
        </View>

        {/* Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.settingGroup}>
            <SettingRow
              icon="notifications-outline"
              iconColor={Colors.accentLight}
              label="Password Reminders"
              sublabel="Get notified when passwords are due"
              right={
                <Switch
                  value={notifications}
                  onValueChange={v => {
                    setNotifications(v);
                    Toast.show({
                      type: 'success',
                      text1: v ? 'Reminders enabled' : 'Reminders disabled',
                    });
                  }}
                  trackColor={{ false: Colors.bgInput, true: Colors.accent }}
                  thumbColor={Colors.white}
                />
              }
              styles={styles}
              Colors={Colors}
            />
            <View style={styles.rowDivider} />

            {/* Appearance — real theme switch */}
            <TouchableOpacity
              style={styles.settingRow}
              activeOpacity={1}
            >
              <View style={[styles.settingIconWrap, { backgroundColor: Colors.accentLight + '22' }]}>
                <Ionicons name="color-palette-outline" size={18} color={Colors.accentLight} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={styles.settingLabel}>Appearance</Text>
                <Text style={styles.settingSub}>{isDark ? 'Dark mode' : 'Light mode'}</Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: Colors.bgInput, true: Colors.accentMuted }}
                thumbColor={Colors.accentLight}
              />
            </TouchableOpacity>

            <View style={styles.rowDivider} />
            <SettingRow
              icon="language-outline"
              iconColor={Colors.accentLight}
              label="Language"
              sublabel="English"
              onPress={() => handleComingSoon('Language settings')}
              styles={styles}
              Colors={Colors}
            />
          </View>
        </View>

        {/* Vault */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vault</Text>
          <View style={styles.settingGroup}>
            <SettingRow
              icon="cloud-upload-outline"
              iconColor={Colors.accentLight}
              label="Export Vault"
              sublabel="Download an encrypted backup"
              onPress={() => handleComingSoon('Export vault')}
              styles={styles}
              Colors={Colors}
            />
            <View style={styles.rowDivider} />
            <SettingRow
              icon="cloud-download-outline"
              iconColor={Colors.accentLight}
              label="Import Vault"
              sublabel="Restore from a backup file"
              onPress={() => handleComingSoon('Import vault')}
              styles={styles}
              Colors={Colors}
            />
            <View style={styles.rowDivider} />
            <SettingRow
              icon="folder-outline"
              iconColor={Colors.accentLight}
              label="Manage Categories"
              sublabel="Add or remove custom categories"
              onPress={() => handleComingSoon('Manage categories')}
              styles={styles}
              Colors={Colors}
            />
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.settingGroup}>
            <SettingRow
              icon="shield-checkmark-outline"
              iconColor={Colors.accentLight}
              label="Vault"
              sublabel="Version 1.0.0"
              styles={styles}
              Colors={Colors}
            />
            <View style={styles.rowDivider} />
            <SettingRow
              icon="document-text-outline"
              iconColor={Colors.accentLight}
              label="Privacy Policy"
              onPress={() => navigation.navigate('PrivacyPolicy')}
              styles={styles}
              Colors={Colors}
            />
            <View style={styles.rowDivider} />
            <SettingRow
              icon="help-circle-outline"
              iconColor={Colors.accentLight}
              label="Help & Support"
              onPress={() => navigation.navigate('HelpSupport')}
              styles={styles}
              Colors={Colors}
            />
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <View style={styles.settingGroup}>
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              disabled={loggingOut}
              activeOpacity={0.7}
            >
              {loggingOut ? (
                <ActivityIndicator size="small" color={Colors.danger} />
              ) : (
                <>
                  <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
                  <Text style={styles.logoutText}>Log Out</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.footer}>
          Vault · Built with ♥ · All data encrypted with AES-256
        </Text>

      </ScrollView>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={confirmLogoutVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmLogoutVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Log Out</Text>
            <Text style={styles.modalBody}>
              Are you sure you want to log out of Vault?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setConfirmLogoutVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalLogoutBtn}
                onPress={doLogout}
                activeOpacity={0.7}
              >
                <Text style={styles.modalLogoutText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MPIN Setup Modal */}
      <Modal
        visible={mpinModalVisible}
        animationType="slide"
        transparent
        onRequestClose={resetMPINModal}
      >
        <View style={styles.mpinOverlay}>
          <View style={styles.mpinCard}>

            <View style={styles.mpinHeader}>
              <View>
                <Text style={styles.mpinTitle}>{MPIN_MODE_LABELS[mpinMode].title}</Text>
                <Text style={styles.mpinSub}>{MPIN_MODE_LABELS[mpinMode].sub}</Text>
              </View>
              <TouchableOpacity onPress={resetMPINModal}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Animated.View style={[styles.mpinDotsRow, { transform: [{ translateX: mpinShake }] }]}>
              {[0,1,2,3].map(i => (
                <View
                  key={i}
                  style={[
                    styles.mpinDot,
                    i < mpinInput.length && (mpinError ? styles.mpinDotError : styles.mpinDotFilled),
                  ]}
                />
              ))}
            </Animated.View>
            <Text style={[styles.mpinErrorText, !mpinError && { opacity: 0 }]}>
              {mpinError || ' '}
            </Text>

            <View style={styles.mpinNumpad}>
              {NUMPAD_ROWS.map((row, ri) => (
                <View key={ri} style={styles.mpinNumRow}>
                  {row.map((key, ki) => {
                    if (key === '') return <View key={ki} style={styles.mpinKeyPlaceholder} />;
                    if (key === 'del') {
                      return (
                        <TouchableOpacity
                          key={ki}
                          style={styles.mpinKey}
                          onPress={() => setMPINInput(p => p.slice(0, -1))}
                          activeOpacity={0.6}
                        >
                          <Ionicons name="backspace-outline" size={22} color={Colors.textMuted} />
                        </TouchableOpacity>
                      );
                    }
                    return (
                      <TouchableOpacity
                        key={ki}
                        style={styles.mpinKey}
                        onPress={() => handleMPINDigit(key)}
                        activeOpacity={0.6}
                      >
                        <Text style={styles.mpinKeyText}>{key}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
            </View>

          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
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
      gap: 8,
    },
    profileCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: C.bgCard,
      borderRadius: 16,
      padding: 16,
      borderWidth: 1,
      borderColor: C.border,
      marginBottom: 8,
    },
    avatarWrap: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: C.accentMuted,
      borderWidth: 2,
      borderColor: C.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: 18,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
    },
    profileInfo: {
      flex: 1,
      gap: 2,
    },
    profileName: {
      fontSize: 16,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    profileUsername: {
      fontSize: 13,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
    },
    profileEmail: {
      fontSize: 12,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    editProfileBtn: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: C.accentMuted,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: C.accent + '50',
    },
    vaultIdCard: {
      backgroundColor: C.bgCard,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: C.accent + '30',
      alignItems: 'center',
      gap: 4,
      marginBottom: 8,
    },
    vaultIdLabel: {
      fontSize: 10,
      fontFamily: Fonts.label,
      color: C.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 1,
    },
    vaultId: {
      fontSize: 20,
      color: C.accentLight,
      letterSpacing: 3,
      fontFamily: 'monospace',
    },
    vaultIdHint: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
      textAlign: 'center',
    },
    section: {
      gap: 8,
      marginBottom: 6,
    },
    sectionTitle: {
      fontSize: 11,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      paddingLeft: 4,
    },
    settingGroup: {
      backgroundColor: C.bgCard,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: C.border,
      overflow: 'hidden',
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
    },
    settingIconWrap: {
      width: 34,
      height: 34,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    settingInfo: {
      flex: 1,
      gap: 2,
    },
    settingLabel: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    settingSub: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    rowDivider: {
      height: 1,
      backgroundColor: C.border,
      marginLeft: 60,
    },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      padding: 16,
    },
    logoutText: {
      fontSize: 15,
      fontFamily: Fonts.bodyMedium,
      color: C.danger,
    },
    footer: {
      textAlign: 'center',
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
      marginTop: 8,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 32,
    },
    modalCard: {
      width: '100%',
      backgroundColor: C.bgCard,
      borderRadius: 16,
      padding: 24,
      borderWidth: 1,
      borderColor: C.border,
      gap: 12,
    },
    modalTitle: {
      fontSize: 17,
      fontFamily: Fonts.headline,
      color: C.text,
    },
    modalBody: {
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.textMuted,
      lineHeight: 20,
    },
    modalActions: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 4,
    },
    modalCancelBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: C.border,
      alignItems: 'center',
    },
    modalCancelText: {
      fontSize: 14,
      fontFamily: Fonts.labelMedium,
      color: C.textMuted,
    },
    modalLogoutBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      backgroundColor: C.danger + '22',
      borderWidth: 1,
      borderColor: C.danger + '60',
      alignItems: 'center',
    },
    modalLogoutText: {
      fontSize: 14,
      fontFamily: Fonts.labelMedium,
      color: C.danger,
    },
    mpinOverlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    mpinCard:     { backgroundColor: C.bgCard, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36 },
    mpinHeader:   { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 },
    mpinTitle:    { fontSize: 18, fontFamily: Fonts.headline, color: C.text },
    mpinSub:      { fontSize: 13, fontFamily: Fonts.body, color: C.textMuted, marginTop: 3 },
    mpinDotsRow:  { flexDirection: 'row', gap: 18, justifyContent: 'center', marginBottom: 8 },
    mpinDot:      { width: 15, height: 15, borderRadius: 8, borderWidth: 2, borderColor: C.accentLight, backgroundColor: 'transparent' },
    mpinDotFilled:{ backgroundColor: C.accentLight, borderColor: C.accentLight },
    mpinDotError: { backgroundColor: C.danger, borderColor: C.danger },
    mpinErrorText:{ fontSize: 12, fontFamily: Fonts.body, color: C.danger, textAlign: 'center', height: 18, marginBottom: 20 },
    mpinNumpad:   { gap: 12, alignItems: 'center' },
    mpinNumRow:   { flexDirection: 'row', gap: 14 },
    mpinKey:      { width: 68, height: 68, borderRadius: 16, backgroundColor: C.bgInput, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
    mpinKeyPlaceholder: { width: 68, height: 68 },
    mpinKeyText:  { fontSize: 22, fontFamily: Fonts.headline, color: C.text },
    pinWarningCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: '#F59E0B15',
      borderRadius: 14,
      borderWidth: 1,
      borderColor: '#F59E0B50',
      padding: 14,
      marginBottom: 6,
    },
    pinWarningIconWrap: {
      width: 38,
      height: 38,
      borderRadius: 10,
      backgroundColor: '#F59E0B20',
      alignItems: 'center',
      justifyContent: 'center',
    },
    pinWarningTitle: {
      fontSize: 13,
      fontFamily: Fonts.bodyMedium,
      color: '#F59E0B',
    },
    pinWarningSub: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    pinWarningBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    pinWarningBtnText: {
      fontSize: 13,
      fontFamily: Fonts.bodyMedium,
      color: '#F59E0B',
    },
  });
}
