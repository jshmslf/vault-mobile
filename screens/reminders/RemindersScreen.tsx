import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import SkeletonBox from '../../src/components/SkeletonBox';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useUserStore } from '../../src/store/useUserStore';
import { useVaultStore } from '../../src/store/useVaultStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import client from '../../src/api/client';
import { getPasswordHealth } from '../../src/utils/passwordHealth';
import { AppTabParamList } from '../../src/navigation/types';

type Nav = BottomTabNavigationProp<AppTabParamList>;

interface VaultEntry {
  id:            string;
  name:          string;
  lastChangedAt: string;
  categoryName:  string | null;
  categoryColor: string | null;
  isFavorite:    boolean;
}

type FilterType = 'all' | 'overdue' | 'aging' | 'healthy';

const filterLabels: Record<FilterType, string> = {
  all:     'All',
  overdue: 'Old',
  aging:   'Aging',
  healthy: 'Healthy',
};

export default function RemindersScreen() {
  const navigation      = useNavigation<Nav>();
  const user            = useUserStore(s => s.user);
  const setOverdueCount = useVaultStore(s => s.setOverdueCount);
  const Colors          = useThemeStore(s => s.colors);
  const styles          = useMemo(() => makeStyles(Colors), [Colors]);

  const [entries,    setEntries]    = useState<VaultEntry[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState<FilterType>('all');

  const fetchEntries = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await client.get(`/vault/entries?userId=${user.id}`);
      setEntries(data.entries);
    } catch {
      // silent
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchEntries();

    const timer = setTimeout(() => {
      const overdue = entries.filter(
        e => getPasswordHealth(e.lastChangedAt).status === 'overdue'
      );
      if (overdue.length > 0) {
        Toast.show({
          type: 'warning',
          text1: `${overdue.length} old password${overdue.length > 1 ? 's' : ''}`,
          text2: 'Tap to view and update them now',
        });
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [fetchEntries]);

  function onRefresh() {
    setRefreshing(true);
    fetchEntries();
  }

  const sorted = [...entries].sort((a, b) => {
    const order = { overdue: 0, aging: 1, healthy: 2, unknown: 3 };
    const aStatus = getPasswordHealth(a.lastChangedAt).status;
    const bStatus = getPasswordHealth(b.lastChangedAt).status;
    return order[aStatus] - order[bStatus];
  });

  const filtered = sorted.filter(e => {
    if (filter === 'all') return true;
    return getPasswordHealth(e.lastChangedAt).status === filter;
  });

  const overdueCount  = entries.filter(e => getPasswordHealth(e.lastChangedAt).status === 'overdue').length;
  const agingCount    = entries.filter(e => getPasswordHealth(e.lastChangedAt).status === 'aging').length;
  const healthyCount  = entries.filter(e => getPasswordHealth(e.lastChangedAt).status === 'healthy').length;

  React.useEffect(() => { setOverdueCount(overdueCount); }, [overdueCount]);

  if (loading) return <RemindersSkeleton />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      <View style={styles.header}>
        <Text style={styles.title}>Password Health</Text>
        <Text style={styles.subtitle}>{entries.length} entries tracked</Text>
      </View>

      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { borderColor: Colors.danger + '40', backgroundColor: Colors.bgCard }]}>
          <Text style={[styles.summaryNum, { color: Colors.danger }]}>{overdueCount}</Text>
          <Text style={styles.summaryLabel}>Old</Text>
        </View>
        <View style={[styles.summaryCard, { borderColor: Colors.warning + '40', backgroundColor: Colors.bgCard }]}>
          <Text style={[styles.summaryNum, { color: Colors.warning }]}>{agingCount}</Text>
          <Text style={styles.summaryLabel}>Aging</Text>
        </View>
        <View style={[styles.summaryCard, { borderColor: Colors.success + '40', backgroundColor: Colors.bgCard }]}>
          <Text style={[styles.summaryNum, { color: Colors.success }]}>{healthyCount}</Text>
          <Text style={styles.summaryLabel}>Healthy</Text>
        </View>
      </View>

      <View style={styles.filterRow}>
        {(['all', 'overdue', 'aging', 'healthy'] as FilterType[]).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {filterLabels[f]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.accent}
          />
        }
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="checkmark-circle-outline" size={48} color={Colors.success} />
            <Text style={styles.emptyText}>All good here!</Text>
            <Text style={styles.emptySub}>No passwords in this category</Text>
          </View>
        ) : (
          filtered.map(entry => {
            const health = getPasswordHealth(entry.lastChangedAt);

            const healthColor =
              health.status === 'overdue' ? Colors.danger  :
              health.status === 'aging'   ? Colors.warning :
              Colors.success;

            const bgColor     = healthColor + '11';
            const borderColor = healthColor + '40';

            return (
              <TouchableOpacity
                key={entry.id}
                style={[styles.entryCard, { borderLeftColor: healthColor }]}
                onPress={() => navigation.navigate('Vault', { screen: 'EntryDetail', params: { entryId: entry.id } })}
                activeOpacity={0.7}
              >
                <View style={styles.entryInfo}>
                  <View style={styles.entryNameRow}>
                    <Text style={styles.entryName}>{entry.name}</Text>
                    {entry.isFavorite && (
                      <Ionicons name="star" size={12} color={Colors.warning} />
                    )}
                  </View>
                  <Text style={styles.entryCat}>
                    {entry.categoryName || 'Uncategorized'}
                  </Text>
                  <Text style={[styles.entryAge, { color: healthColor }]}>
                    {health.status === 'overdue'
                      ? `${health.ageInDays} day/s old — needs update`
                      : health.status === 'aging'
                      ? `${health.ageInDays} day/s old, due in ${health.daysUntilDue} day/s`
                      : `${health.ageInDays} day/s old, healthy`
                    }
                  </Text>
                </View>

                <View style={styles.entryRight}>
                  <View style={[styles.badge, { backgroundColor: bgColor, borderColor }]}>
                    <Text style={[styles.badgeText, { color: healthColor }]}>
                      {health.status === 'overdue' ? 'Old'     :
                       health.status === 'aging'   ? 'Aging'   : 'Healthy'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function RemindersSkeleton() {
  const Colors = useThemeStore(s => s.colors);
  const entryRow = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingVertical: 12, paddingHorizontal: 16 };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      {/* header */}
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 6 }}>
        <SkeletonBox width={160} height={22} borderRadius={8} />
        <SkeletonBox width={100} height={13} borderRadius={6} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 20 }} scrollEnabled={false} showsVerticalScrollIndicator={false}>
        {/* 3 stat cards */}
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 16 }}>
          <SkeletonBox width="30%" height={70} borderRadius={14} />
          <SkeletonBox width="30%" height={70} borderRadius={14} />
          <SkeletonBox width="30%" height={70} borderRadius={14} />
        </View>

        {/* filter tabs */}
        <View style={{ flexDirection: 'row', gap: 0, borderBottomWidth: 1, borderBottomColor: Colors.border, marginBottom: 8 }}>
          {[55, 50, 55, 65].map((w, i) => (
            <View key={i} style={{ paddingHorizontal: 14, paddingVertical: 10 }}>
              <SkeletonBox width={w} height={13} borderRadius={6} />
            </View>
          ))}
        </View>

        {/* entry rows */}
        {[0,1,2,3,4,5].map(i => (
          <View key={i} style={[entryRow, { borderBottomWidth: 1, borderBottomColor: Colors.border }]}>
            <View style={{ width: 4, height: 40, borderRadius: 2, backgroundColor: Colors.bgCard }} />
            <View style={{ flex: 1, gap: 6 }}>
              <SkeletonBox width={130} height={14} borderRadius={6} />
              <SkeletonBox width={90} height={11} borderRadius={5} />
            </View>
            <SkeletonBox width={55} height={22} borderRadius={20} />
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
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 4,
    },
    title: {
      fontSize: 24,
      fontFamily: Fonts.headline,
      color: C.text,
    },
    subtitle: {
      fontSize: 13,
      fontFamily: Fonts.body,
      color: C.textMuted,
      marginTop: 2,
    },
    summaryRow: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingVertical: 14,
      gap: 10,
    },
    summaryCard: {
      flex: 1,
      borderRadius: 12,
      padding: 12,
      alignItems: 'center',
      borderWidth: 1,
    },
    summaryNum: {
      fontSize: 24,
      fontFamily: Fonts.headline,
    },
    summaryLabel: {
      fontSize: 10,
      fontFamily: Fonts.label,
      color: C.textMuted,
      marginTop: 2,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    filterRow: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      gap: 8,
      marginBottom: 12,
    },
    filterTab: {
      flex: 1,
      paddingVertical: 7,
      borderRadius: 8,
      alignItems: 'center',
      backgroundColor: C.bgCard,
      borderWidth: 1,
      borderColor: C.border,
    },
    filterTabActive: {
      backgroundColor: C.accentMuted,
      borderColor: C.accent,
    },
    filterText: {
      fontSize: 11,
      fontFamily: Fonts.label,
      color: C.textMuted,
    },
    filterTextActive: {
      color: C.accentLight,
      fontFamily: Fonts.labelMedium,
    },
    listContent: {
      paddingHorizontal: 20,
      paddingBottom: 48,
      gap: 8,
    },
    entryCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: C.bgCard,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: C.border,
      borderLeftWidth: 4,
      gap: 12,
    },
    entryInfo: {
      flex: 1,
      gap: 3,
    },
    entryNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    entryName: {
      fontSize: 15,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    entryCat: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    entryAge: {
      fontSize: 11,
      fontFamily: Fonts.label,
      marginTop: 2,
    },
    entryRight: {
      alignItems: 'flex-end',
      gap: 6,
    },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 20,
      borderWidth: 1,
    },
    badgeText: {
      fontSize: 10,
      fontFamily: Fonts.labelMedium,
    },
    emptyWrap: {
      alignItems: 'center',
      paddingTop: 80,
      gap: 10,
    },
    emptyText: {
      fontSize: 16,
      fontFamily: Fonts.bodyMedium,
      color: C.textMuted,
    },
    emptySub: {
      fontSize: 13,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
  });
}
