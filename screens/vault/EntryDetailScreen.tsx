import React, { useMemo, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, Modal, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Clipboard from 'expo-clipboard';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useUserStore } from '../../src/store/useUserStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import client from '../../src/api/client';
import { getPasswordHealth } from '../../src/utils/passwordHealth';
import { maskByLabel } from '../../src/utils/mask';
import { VaultStackParamList } from '../../src/navigation/types';
import { LOGO_DEV_KEY } from '../../src/constants/keys';
import MPINGate from '../../src/components/MPINGate';
import SkeletonBox from '../../src/components/SkeletonBox';

function EntryIcon({ logoDomain, size, accentColor, accentLightColor }: { logoDomain: string | null; size: number; accentColor: string; accentLightColor: string }) {
  const r = size * 0.28;
  if (logoDomain) {
    return (
      <Image
        source={{ uri: `https://img.logo.dev/${logoDomain}?token=${LOGO_DEV_KEY}&format=png&size=${size * 2}` }}
        style={{ width: size, height: size, borderRadius: r }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View style={{ width: size, height: size, borderRadius: r, backgroundColor: accentColor + '22', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name="lock-closed" size={size * 0.44} color={accentLightColor} />
    </View>
  );
}

type Nav   = NativeStackNavigationProp<VaultStackParamList>;
type Route = RouteProp<VaultStackParamList, 'EntryDetail'>;

interface Credential {
  id:              string;
  credIdentifiers: string | null;
  credType:        string | null;
  credUsername:    string | null;
  credEmail:       string | null;
  password:        string;
}

interface PasswordHistoryItem {
  id:        string;
  changedAt: string;
  password:  string;
}

interface EntryDetail {
  id:            string;
  name:          string;
  websiteUrl:    string | null;
  notes:         string | null;
  isFavorite:    boolean;
  lastChangedAt: string;
  categoryName:  string | null;
  categoryColor: string | null;
  logoDomain:    string | null;
  ageInDays:     number | null;
  passwordHealth: 'healthy' | 'aging' | 'overdue' | 'unknown';
}

export default function EntryDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route      = useRoute<Route>();
  const user       = useUserStore(s => s.user);
  const Colors     = useThemeStore(s => s.colors);
  const styles     = useMemo(() => makeStyles(Colors), [Colors]);
  const { entryId } = route.params;

  const [entry,       setEntry]       = useState<EntryDetail | null>(null);
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [showPass,             setShowPass]             = useState<Record<string, boolean>>({});
  const [history,              setHistory]              = useState<PasswordHistoryItem[]>([]);
  const [showOldPass,          setShowOldPass]          = useState<Record<string, boolean>>({});
  const [deleting,             setDeleting]             = useState(false);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);

  const fetchEntry = useCallback(async () => {
    try {
      const [entryRes, historyRes] = await Promise.all([
        client.get(`/vault/entries/${entryId}`),
        client.get(`/vault/entries/${entryId}/history`),
      ]);
      setEntry(entryRes.data.entry);
      setCredentials(entryRes.data.credentials);
      setHistory(historyRes.data.history || []);
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to load entry' });
    } finally {
      setLoading(false);
    }
  }, [entryId]);

  useFocusEffect(useCallback(() => { fetchEntry(); }, [fetchEntry]));

  async function copyToClipboard(value: string, label: string) {
    await Clipboard.setStringAsync(value);
    Toast.show({
      type: 'success',
      text1: `${label} copied`,
      text2: 'Copied to clipboard',
    });
  }

  function handleDelete() {
    setConfirmDeleteVisible(true);
  }

  async function doDelete() {
    setConfirmDeleteVisible(false);
    try {
      setDeleting(true);
      await client.delete(`/vault/entries/${entryId}`);
      Toast.show({ type: 'success', text1: 'Entry deleted' });
      navigation.goBack();
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to delete entry' });
    } finally {
      setDeleting(false);
    }
  }

  async function toggleFavorite() {
    if (!entry) return;
    try {
      await client.patch(`/vault/entries/${entryId}`, {
        isFavorite: !entry.isFavorite,
      });
      setEntry(prev => prev ? { ...prev, isFavorite: !prev.isFavorite } : prev);
      Toast.show({
        type: 'success',
        text1: entry.isFavorite ? 'Removed from favorites' : 'Added to favorites',
      });
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to update favorite' });
    }
  }

  if (loading) return <EntryDetailSkeleton />;

  if (!entry) {
    return (
      <View style={styles.centered}>
        <Text style={{ color: Colors.textMuted }}>Entry not found</Text>
      </View>
    );
  }

  const healthColor =
    entry.passwordHealth === 'overdue' ? Colors.danger  :
    entry.passwordHealth === 'aging'   ? Colors.warning :
    Colors.success;

  const healthLabel =
    entry.passwordHealth === 'overdue' ? 'Old - change now' :
    entry.passwordHealth === 'aging'   ? `Aging - ${getPasswordHealth(entry.lastChangedAt).daysUntilDue} days left` :
    `Healthy. ${entry.ageInDays} day/s old`;

  return (
    <MPINGate>
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Entry Detail</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => navigation.navigate('EditEntry', { entryId })} style={styles.editBtn}>
            <Ionicons name="create-outline" size={22} color={Colors.accentLight} />
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleFavorite} style={styles.favBtn}>
            <Ionicons
              name={entry.isFavorite ? 'star' : 'star-outline'}
              size={22}
              color={entry.isFavorite ? Colors.warning : Colors.textMuted}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        <View style={styles.entryHeader}>
          <View style={styles.entryIcon}>
            <EntryIcon logoDomain={entry.logoDomain} size={64} accentColor={Colors.accent} accentLightColor={Colors.accentLight} />
          </View>
          <Text style={styles.entryName}>{entry.name}</Text>
          <Text style={styles.entryCat}>
            {entry.categoryName || 'Uncategorized'}
          </Text>
        </View>

        <View style={[styles.healthCard, { borderColor: healthColor + '40', backgroundColor: healthColor + '11' }]}>
          <View style={[styles.healthDot, { backgroundColor: healthColor }]} />
          <Text style={[styles.healthText, { color: healthColor }]}>{healthLabel}</Text>
        </View>

        {credentials.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Credentials</Text>

            {credentials.map(cred => {
              const secretLabel = cred.credType === 'pin' ? 'PIN' : cred.credType === 'text' ? 'Text' : 'Password';
              const revealed    = showPass[cred.id] ?? false;

              let idFields: { label: string; value: string }[] = [];
              if (cred.credIdentifiers) {
                try { idFields = JSON.parse(cred.credIdentifiers); } catch {}
              }
              if (idFields.length === 0 && (cred.credUsername || cred.credEmail)) {
                idFields = cred.credEmail
                  ? [{ label: 'Email', value: cred.credEmail }]
                  : [{ label: 'Username', value: cred.credUsername! }];
              }

              return (
                <View key={cred.id} style={[styles.fieldCard, { marginBottom: 8 }]}>

                  {idFields.map((field, i) => (
                    <View key={i}>
                      <Text style={styles.fieldLabel}>{field.label}</Text>
                      <View style={styles.fieldRow}>
                        <Text style={styles.fieldValue}>{maskByLabel(field.label, field.value)}</Text>
                        <TouchableOpacity
                          style={styles.copyBtn}
                          onPress={() => copyToClipboard(field.value, field.label)}
                        >
                          <Ionicons name="copy-outline" size={15} color={Colors.accentLight} />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.fieldDivider} />
                    </View>
                  ))}

                  <Text style={styles.fieldLabel}>{secretLabel}</Text>
                  <View style={styles.fieldRow}>
                    <Text style={[styles.fieldValue, !revealed && styles.passwordHidden]}>
                      {revealed ? cred.password : '••••••••••••'}
                    </Text>
                    <View style={styles.fieldActions}>
                      <TouchableOpacity
                        style={styles.copyBtn}
                        onPress={() => setShowPass(s => ({ ...s, [cred.id]: !s[cred.id] }))}
                      >
                        <Ionicons
                          name={revealed ? 'eye-off-outline' : 'eye-outline'}
                          size={15}
                          color={Colors.textMuted}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.copyBtn}
                        onPress={() => copyToClipboard(cred.password, secretLabel)}
                      >
                        <Ionicons name="copy-outline" size={15} color={Colors.accentLight} />
                      </TouchableOpacity>
                    </View>
                  </View>

                </View>
              );
            })}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>

          {entry.websiteUrl && (
            <View style={styles.fieldCard}>
              <Text style={styles.fieldLabel}>Website</Text>
              <View style={styles.fieldRow}>
                <Text style={[styles.fieldValue, { color: Colors.accentLight }]} numberOfLines={1}>
                  {entry.websiteUrl}
                </Text>
                <TouchableOpacity
                  style={styles.copyBtn}
                  onPress={() => copyToClipboard(entry.websiteUrl!, 'Website')}
                >
                  <Ionicons name="copy-outline" size={15} color={Colors.accentLight} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {entry.notes && (
            <View style={styles.fieldCard}>
              <Text style={styles.fieldLabel}>Notes</Text>
              <Text style={[styles.fieldValue, { marginTop: 4, lineHeight: 20 }]}>
                {entry.notes}
              </Text>
            </View>
          )}

          <View style={styles.fieldCard}>
            <Text style={styles.fieldLabel}>Last Password Change</Text>
            <Text style={styles.fieldValue}>
              {new Date(entry.lastChangedAt).toLocaleDateString('en-PH', {
                year: 'numeric', month: 'long', day: 'numeric',
              })}
              {' '}({entry.ageInDays} days ago)
            </Text>
          </View>
        </View>

        {history.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Password History</Text>
            {history.map(h => {
              const revealed = showOldPass[h.id] ?? false;
              return (
                <View key={h.id} style={styles.fieldCard}>
                  <Text style={styles.fieldLabel}>
                    {new Date(h.changedAt).toLocaleDateString('en-PH', {
                      year: 'numeric', month: 'short', day: 'numeric',
                    })}
                  </Text>
                  <View style={styles.fieldRow}>
                    <Text style={[styles.fieldValue, !revealed && styles.passwordHidden]}>
                      {revealed ? h.password : '••••••••••••'}
                    </Text>
                    <View style={styles.fieldActions}>
                      <TouchableOpacity
                        style={styles.copyBtn}
                        onPress={() => setShowOldPass(s => ({ ...s, [h.id]: !s[h.id] }))}
                      >
                        <Ionicons
                          name={revealed ? 'eye-off-outline' : 'eye-outline'}
                          size={15}
                          color={Colors.textMuted}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.copyBtn}
                        onPress={() => copyToClipboard(h.password, 'Old password')}
                      >
                        <Ionicons name="copy-outline" size={15} color={Colors.accentLight} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.deleteBtn}
            onPress={handleDelete}
            disabled={deleting}
          >
            {deleting
              ? <ActivityIndicator size="small" color={Colors.danger} />
              : <>
                  <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                  <Text style={styles.deleteBtnText}>Delete Entry</Text>
                </>
            }
          </TouchableOpacity>
        </View>

      </ScrollView>

      <Modal
        visible={confirmDeleteVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDeleteVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Delete Entry</Text>
            <Text style={styles.modalBody}>
              Are you sure you want to delete "{entry?.name}"? This cannot be undone.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setConfirmDeleteVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDeleteBtn}
                onPress={doDelete}
                activeOpacity={0.7}
              >
                <Text style={styles.modalDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
    </MPINGate>
  );
}

function EntryDetailSkeleton() {
  const Colors = useThemeStore(s => s.colors);
  const fieldRow = { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, paddingVertical: 10 };
  const divider = { height: 1, backgroundColor: Colors.border };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      {/* header bar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
        <SkeletonBox width={32} height={32} borderRadius={8} />
        <SkeletonBox width={100} height={16} borderRadius={6} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <SkeletonBox width={32} height={32} borderRadius={8} />
          <SkeletonBox width={32} height={32} borderRadius={8} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} scrollEnabled={false} showsVerticalScrollIndicator={false}>
        {/* entry header */}
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 10 }}>
          <SkeletonBox width={72} height={72} borderRadius={20} />
          <SkeletonBox width={160} height={18} borderRadius={8} />
          <SkeletonBox width={80} height={13} borderRadius={6} />
        </View>

        {/* health card */}
        <SkeletonBox width="100%" height={64} borderRadius={14} />

        {/* credential cards */}
        <SkeletonBox width="100%" height={110} borderRadius={14} />
        <SkeletonBox width="100%" height={110} borderRadius={14} />

        {/* detail rows */}
        {[0,1,2].map(i => (
          <View key={i}>
            <View style={fieldRow}>
              <SkeletonBox width={70} height={11} borderRadius={5} />
              <SkeletonBox width={140} height={14} borderRadius={6} />
            </View>
            {i < 2 && <View style={divider} />}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    centered: {
      flex: 1,
      backgroundColor: C.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    backBtn: { padding: 4 },
    headerTitle: {
      fontSize: 17,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    editBtn: { padding: 4 },
    favBtn:  { padding: 4 },
    content: {
      padding: 20,
      paddingBottom: 48,
    },
    entryHeader: {
      alignItems: 'center',
      marginBottom: 20,
      gap: 6,
    },
    entryIcon: {
      width: 64,
      height: 64,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    entryName: {
      fontSize: 22,
      fontFamily: Fonts.headline,
      color: C.text,
    },
    entryCat: {
      fontSize: 13,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    healthCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      marginBottom: 20,
    },
    healthDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    healthText: {
      fontSize: 13,
      fontFamily: Fonts.bodyMedium,
    },
    section: {
      marginBottom: 20,
      gap: 8,
    },
    sectionTitle: {
      fontSize: 11,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 4,
    },
    fieldCard: {
      backgroundColor: C.bgCard,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: C.border,
    },
    fieldLabel: {
      fontSize: 11,
      fontFamily: Fonts.label,
      color: C.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginBottom: 6,
    },
    fieldRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    fieldDivider: {
      height: 1,
      backgroundColor: C.border,
      marginVertical: 10,
    },
    fieldValue: {
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.text,
      flex: 1,
    },
    passwordHidden: {
      fontSize: 18,
      letterSpacing: 2,
      color: C.textMuted,
    },
    fieldActions: {
      flexDirection: 'row',
      gap: 6,
    },
    copyBtn: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: C.accentMuted,
      width: 30,
      height: 30,
      borderRadius: 7,
    },
    actions: {
      marginTop: 8,
    },
    deleteBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      padding: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.danger + '40',
      backgroundColor: C.danger + '11',
    },
    deleteBtnText: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.danger,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    modalCard: {
      width: '100%',
      backgroundColor: C.bgCard,
      borderRadius: 16,
      padding: 20,
      gap: 12,
    },
    modalTitle: {
      fontSize: 17,
      fontFamily: Fonts.headline,
      color: C.text,
      textAlign: 'center',
    },
    modalBody: {
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.textMuted,
      textAlign: 'center',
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
    modalDeleteBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      backgroundColor: C.danger + '18',
      alignItems: 'center',
    },
    modalDeleteText: {
      fontSize: 14,
      fontFamily: Fonts.labelMedium,
      color: C.danger,
    },
  });
}
