import React, { useMemo, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, RefreshControl, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useUserStore } from '../../src/store/useUserStore';
import { useVaultStore } from '../../src/store/useVaultStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import client from '../../src/api/client';
import { getPasswordHealth } from '../../src/utils/passwordHealth';
import { maskByLabel } from '../../src/utils/mask';
import { LOGO_DEV_KEY } from '../../src/constants/keys';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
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
      <Ionicons name="lock-closed" size={size * 0.48} color={accentLightColor} />
    </View>
  );
}

interface VaultEntry {
  id: string;
  name: string;
  websiteUrl: string | null;
  isFavorite: boolean;
  lastChangedAt: string;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  logoDomain:      string | null;
  credIdentifiers: string | null;
  credUsername:    string | null;
  credEmail:       string | null;
}

interface Stats {
  total: number;
  expiringSoon: number;
  overdue: number;
  favorites: number;
}

export default function DashboardScreen() {
  const user            = useUserStore(s => s.user);
  const setOverdueCount = useVaultStore(s => s.setOverdueCount);
  const Colors          = useThemeStore(s => s.colors);
  const styles          = useMemo(() => makeStyles(Colors), [Colors]);

  const [entries, setEntries] = useState<VaultEntry[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, expiringSoon: 0, overdue: 0, favorites: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchEntries = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await client.get(`/vault/entries?userId=${user.id}`);
      const all: VaultEntry[] = data.entries;

      setEntries(all);

      let expiringSoon = 0;
      let overdue = 0;
      let favorites = 0;

      all.forEach(e => {
        const health = getPasswordHealth(e.lastChangedAt);
        if (health.status === 'overdue')  overdue++;
        if (health.status === 'aging')    expiringSoon++;
        if (e.isFavorite)                 favorites++;
      });

      setStats({ total: all.length, expiringSoon, overdue, favorites });
      setOverdueCount(overdue);

    } catch (err: any) {
      const msg = err?.message || err?.response?.data?.error || 'Check your connection';
      Toast.show({ type: 'error', text1: 'Failed to load entries', text2: msg });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { fetchEntries(); }, [fetchEntries]));

  function onRefresh() {
    setRefreshing(true);
    fetchEntries();
  }

  function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  function getInitials() {
    if (!user) return '?';
    return `${user.firstName[0]}${user.surname[0]}`.toUpperCase();
  }

  const overdueEntries = entries.filter(e => getPasswordHealth(e.lastChangedAt).status === 'overdue');
  const agingEntries   = entries.filter(e => getPasswordHealth(e.lastChangedAt).status === 'aging');
  const recentEntries  = entries.slice(0, 5);

  if (loading) return <DashboardSkeleton />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Colors.accent}
        />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()}, {user?.firstName}</Text>
          <Text style={styles.greetingSub}>
            {stats.total === 0 ? 'Your vault is empty' : 'Your vault is secure'}
          </Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials()}</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.total}</Text>
          <Text style={styles.statLabel}>Passwords</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNum, stats.expiringSoon > 0 && { color: Colors.warning }]}>
            {stats.expiringSoon}
          </Text>
          <Text style={styles.statLabel}>Expiring Soon</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statNum, stats.overdue > 0 && { color: Colors.danger }]}>
            {stats.overdue}
          </Text>
          <Text style={styles.statLabel}>Old</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.favorites}</Text>
          <Text style={styles.statLabel}>Favorites</Text>
        </View>
      </View>

      {overdueEntries.length > 0 && (
        <View style={styles.warningCard}>
          <View style={styles.warningDot} />
          <Text style={styles.warningText}>
            {overdueEntries.length === 1
              ? `${overdueEntries[0].name} password is old. Change it now.`
              : `${overdueEntries.length} passwords are old. Change them now.`
            }
          </Text>
        </View>
      )}

      {agingEntries.length > 0 && overdueEntries.length === 0 && (
        <View style={[styles.warningCard, styles.agingCard]}>
          <View style={[styles.warningDot, { backgroundColor: Colors.warning }]} />
          <Text style={[styles.warningText, { color: Colors.warning }]}>
            {agingEntries[0].name} password is due soon. Change it within{' '}
            {getPasswordHealth(agingEntries[0].lastChangedAt).daysUntilDue} days.
          </Text>
        </View>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent</Text>
          <Text style={styles.sectionCount}>{entries.length} total</Text>
        </View>

        {entries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="lock-open-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyText}>No entries yet</Text>
            <Text style={styles.emptySubText}>Go to Vault to add your first password</Text>
          </View>
        ) : (
          recentEntries.map(entry => {
            const health = getPasswordHealth(entry.lastChangedAt);
            const healthColor =
              health.status === 'overdue' ? Colors.danger  :
              health.status === 'aging'   ? Colors.warning :
              Colors.success;

            return (
              <View key={entry.id} style={styles.entryCard}>
                <View style={styles.entryIcon}>
                  <EntryIcon logoDomain={entry.logoDomain} size={36} accentColor={Colors.accent} accentLightColor={Colors.accentLight} />
                </View>
                <View style={styles.entryInfo}>
                  <Text style={styles.entryName}>{entry.name}</Text>
                  {(() => {
                    let idFields: { label: string; value: string }[] = [];
                    if (entry.credIdentifiers) { try { idFields = JSON.parse(entry.credIdentifiers); } catch {} }
                    if (idFields.length === 0 && entry.credEmail)    idFields = [{ label: 'Email',    value: entry.credEmail }];
                    if (idFields.length === 0 && entry.credUsername) idFields = [{ label: 'Username', value: entry.credUsername }];
                    const first = idFields[0];
                    return (
                      <Text style={styles.entryCat} numberOfLines={1}>
                        {first ? maskByLabel(first.label, first.value) : (entry.categoryName || 'Uncategorized')}
                      </Text>
                    );
                  })()}
                </View>
                <View style={styles.entryRight}>
                  {entry.isFavorite && (
                    <Ionicons name="star" size={12} color={Colors.warning} style={{ marginBottom: 4 }} />
                  )}
                  <View style={[styles.healthDot, { backgroundColor: healthColor }]} />
                </View>
              </View>
            );
          })
        )}
      </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function DashboardSkeleton() {
  const Colors = useThemeStore(s => s.colors);
  const S = { gap8: { gap: 8 } as const };
  const row = { flexDirection: 'row' as const, gap: 10 };
  const entryRow = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingVertical: 10, paddingHorizontal: 16 };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} scrollEnabled={false} showsVerticalScrollIndicator={false}>
        {/* header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={S.gap8}>
            <SkeletonBox width={140} height={16} borderRadius={8} />
            <SkeletonBox width={100} height={12} borderRadius={6} />
          </View>
          <SkeletonBox width={40} height={40} borderRadius={20} />
        </View>

        {/* stat cards 2x2 */}
        <View style={row}>
          <SkeletonBox width="48%" height={80} borderRadius={14} />
          <SkeletonBox width="48%" height={80} borderRadius={14} />
        </View>
        <View style={row}>
          <SkeletonBox width="48%" height={80} borderRadius={14} />
          <SkeletonBox width="48%" height={80} borderRadius={14} />
        </View>

        {/* warning card */}
        <SkeletonBox width="100%" height={80} borderRadius={14} />

        {/* section label */}
        <SkeletonBox width={80} height={12} borderRadius={6} />

        {/* entry rows */}
        {[0,1,2,3,4].map(i => (
          <View key={i} style={entryRow}>
            <SkeletonBox width={40} height={40} borderRadius={10} />
            <View style={{ flex: 1, gap: 6 }}>
              <SkeletonBox width={120} height={14} borderRadius={6} />
              <SkeletonBox width={80} height={11} borderRadius={5} />
            </View>
            <SkeletonBox width={50} height={20} borderRadius={10} />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    content: {
      padding: 20,
      paddingTop: 56,
      paddingBottom: 32,
    },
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
      marginBottom: 24,
    },
    greeting: {
      fontSize: 20,
      fontFamily: Fonts.headline,
      color: C.text,
    },
    greetingSub: {
      fontSize: 13,
      fontFamily: Fonts.body,
      color: C.textMuted,
      marginTop: 2,
    },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: C.accentMuted,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: C.accent,
    },
    avatarText: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
    },
    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 16,
    },
    statCard: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: C.bgCard,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: C.border,
    },
    statNum: {
      fontSize: 26,
      fontFamily: Fonts.headline,
      color: C.accentLight,
    },
    statLabel: {
      fontSize: 11,
      fontFamily: Fonts.label,
      color: C.textMuted,
      marginTop: 2,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    warningCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: C.danger + '18',
      borderWidth: 1,
      borderColor: C.danger + '40',
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
    },
    agingCard: {
      backgroundColor: C.warning + '12',
      borderColor: C.warning + '40',
    },
    warningDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: C.danger,
      flexShrink: 0,
    },
    warningText: {
      flex: 1,
      fontSize: 12,
      fontFamily: Fonts.body,
      color: C.danger,
      lineHeight: 18,
    },
    section: {
      marginBottom: 20,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    sectionTitle: {
      fontSize: 13,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    sectionCount: {
      fontSize: 12,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    entryCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: C.bgCard,
      borderRadius: 12,
      padding: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: C.border,
    },
    entryIcon: {
      width: 36,
      height: 36,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
    },
    entryInfo: {
      flex: 1,
    },
    entryName: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    entryCat: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
      marginTop: 2,
    },
    entryRight: {
      alignItems: 'center',
    },
    healthDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    emptyCard: {
      alignItems: 'center',
      padding: 32,
      backgroundColor: C.bgCard,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      gap: 8,
    },
    emptyText: {
      fontSize: 15,
      fontFamily: Fonts.bodyMedium,
      color: C.textMuted,
    },
    emptySubText: {
      fontSize: 12,
      fontFamily: Fonts.body,
      color: C.textMuted,
      textAlign: 'center',
    },
  });
}
