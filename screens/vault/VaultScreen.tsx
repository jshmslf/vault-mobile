import React, { useMemo, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, TextInput, RefreshControl,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import SkeletonBox from '../../src/components/SkeletonBox';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useUserStore } from '../../src/store/useUserStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import client from '../../src/api/client';
import { getPasswordHealth } from '../../src/utils/passwordHealth';
import { maskByLabel } from '../../src/utils/mask';
import { AppTabParamList, VaultStackParamList } from '../../src/navigation/types';
import { LOGO_DEV_KEY } from '../../src/constants/keys';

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

type Nav = NativeStackNavigationProp<VaultStackParamList, 'VaultHome'>;

interface Category {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  isDefault: boolean;
}

interface VaultEntry {
  id: string;
  name: string;
  websiteUrl: string | null;
  isFavorite: boolean;
  lastChangedAt: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  logoDomain: string | null;
  credIdentifiers: string | null;
  credUsername: string | null;
  credEmail: string | null;
}

export default function VaultScreen() {
  const navigation  = useNavigation<Nav>();
  const user        = useUserStore(s => s.user);
  const Colors      = useThemeStore(s => s.colors);
  const styles      = useMemo(() => makeStyles(Colors), [Colors]);

  const [entries,    setEntries]    = useState<VaultEntry[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search,     setSearch]     = useState('');
  const [activecat,  setActiveCat]  = useState<string | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const [entriesRes, catsRes] = await Promise.all([
        client.get(`/vault/entries?userId=${user.id}`),
        client.get(`/vault/categories?userId=${user.id}`),
      ]);
      setEntries(entriesRes.data.entries);
      setCategories(catsRes.data.categories);
    } catch (err: any) {
      const msg = err?.message || err?.response?.data?.error || 'Check your connection';
      Toast.show({ type: 'error', text1: 'Failed to load vault', text2: msg });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  function onRefresh() {
    setRefreshing(true);
    fetchData();
  }

  const filtered = entries.filter(e => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase());
    const matchCat    = activecat ? e.categoryId === activecat : true;
    return matchSearch && matchCat;
  });

  const sorted = [
    ...filtered.filter(e => e.isFavorite),
    ...filtered.filter(e => !e.isFavorite),
  ];

  if (loading) return <VaultSkeleton />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      <View style={styles.header}>
        <Text style={styles.title}>Vault</Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={Colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search passwords..."
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <View style={{ height: 44 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        <TouchableOpacity
          style={[styles.filterChip, activecat === null && styles.filterChipActive]}
          onPress={() => setActiveCat(null)}
        >
          <Text style={[styles.filterText, activecat === null && styles.filterTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        {categories.map(cat => (
          <TouchableOpacity
            key={cat.id}
            style={[
              styles.filterChip,
              activecat === cat.id && styles.filterChipActive,
              activecat === cat.id && { borderColor: cat.color || Colors.accent },
            ]}
            onPress={() => setActiveCat(activecat === cat.id ? null : cat.id)}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.filterText,
                activecat === cat.id && { color: cat.color || Colors.accentLight },
              ]}
            >
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      </View>

      <ScrollView
        style={styles.list}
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
        {sorted.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="lock-open-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyText}>
              {search.length > 0 ? 'No results found' : 'No passwords yet'}
            </Text>
            <Text style={styles.emptySub}>
              {search.length > 0
                ? 'Try a different search term'
                : 'Tap + to add your first password'
              }
            </Text>
          </View>
        ) : (
          sorted.map(entry => {
            const health = getPasswordHealth(entry.lastChangedAt);
            const healthColor =
              health.status === 'overdue' ? Colors.danger  :
              health.status === 'aging'   ? Colors.warning :
              Colors.success;

            return (
              <TouchableOpacity
                key={entry.id}
                style={styles.entryCard}
                onPress={() => navigation.navigate('EntryDetail', { entryId: entry.id })}
                activeOpacity={0.7}
              >
                <View style={styles.entryIcon}>
                  <EntryIcon logoDomain={entry.logoDomain} size={42} accentColor={Colors.accent} accentLightColor={Colors.accentLight} />
                </View>

                <View style={styles.entryInfo}>
                  <View style={styles.entryNameRow}>
                    <Text style={styles.entryName}>{entry.name}</Text>
                    {entry.isFavorite && (
                      <Ionicons name="star" size={12} color={Colors.warning} />
                    )}
                  </View>
                  {(() => {
                    let idFields: { label: string; value: string }[] = [];
                    if (entry.credIdentifiers) {
                      try { idFields = JSON.parse(entry.credIdentifiers); } catch {}
                    }
                    if (idFields.length === 0 && entry.credEmail)    idFields = [{ label: 'Email',    value: entry.credEmail }];
                    if (idFields.length === 0 && entry.credUsername) idFields = [{ label: 'Username', value: entry.credUsername }];
                    const first = idFields[0];
                    return first ? (
                      <Text style={styles.entryId} numberOfLines={1}>
                        {maskByLabel(first.label, first.value)}
                      </Text>
                    ) : (
                      <Text style={styles.entryCat} numberOfLines={1}>
                        {entry.categoryName || 'Uncategorized'}
                      </Text>
                    );
                  })()}
                </View>

                <View style={styles.entryRight}>
                  <View style={[styles.healthBadge, { backgroundColor: healthColor + '22' }]}>
                    <View style={[styles.healthDot, { backgroundColor: healthColor }]} />
                    <Text style={[styles.healthText, { color: healthColor }]}>
                      {health.status === 'overdue' ? 'Overdue'  :
                       health.status === 'aging'   ? 'Aging'    : 'Healthy'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddEntry')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>

    </SafeAreaView>
  );
}

function VaultSkeleton() {
  const Colors = useThemeStore(s => s.colors);
  const chipWidths = [60, 80, 70, 90];
  const entryRow = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingVertical: 10, paddingHorizontal: 16 };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      {/* header */}
      <View style={{ paddingHorizontal: 20, paddingVertical: 14 }}>
        <SkeletonBox width={60} height={22} borderRadius={8} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 20 }} scrollEnabled={false} showsVerticalScrollIndicator={false}>
        {/* search bar */}
        <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
          <SkeletonBox width="100%" height={44} borderRadius={12} />
        </View>

        {/* filter chips */}
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 16 }}>
          {chipWidths.map((w, i) => (
            <SkeletonBox key={i} width={w} height={30} borderRadius={20} />
          ))}
        </View>

        {/* entry cards */}
        {[0,1,2,3,4,5,6].map(i => (
          <View key={i} style={[entryRow, { borderBottomWidth: 1, borderBottomColor: Colors.border }]}>
            <SkeletonBox width={40} height={40} borderRadius={10} />
            <View style={{ flex: 1, gap: 6 }}>
              <SkeletonBox width={130} height={14} borderRadius={6} />
              <SkeletonBox width={90} height={11} borderRadius={5} />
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
    centered: {
      flex: 1,
      backgroundColor: C.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 12,
    },
    title: {
      fontSize: 24,
      fontFamily: Fonts.headline,
      color: C.text,
    },
    fab: {
      position: 'absolute',
      bottom: 24,
      right: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: C.accent,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 4,
    },
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: C.bgCard,
      borderRadius: 12,
      marginHorizontal: 20,
      marginBottom: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: C.border,
      gap: 8,
    },
    searchIcon: {
      flexShrink: 0,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.text,
    },
    filterRow: {
      paddingHorizontal: 20,
      gap: 8,
      alignItems: 'flex-start',
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.bgCard,
      maxWidth: 140,
    },
    filterChipActive: {
      borderColor: C.accent,
      backgroundColor: C.accentMuted,
    },
    filterText: {
      fontSize: 12,
      fontFamily: Fonts.label,
      color: C.textMuted,
    },
    filterTextActive: {
      color: C.accentLight,
      fontFamily: Fonts.labelMedium,
    },
    list: {
      flex: 1,
    },
    listContent: {
      paddingHorizontal: 20,
      paddingBottom: 32,
      gap: 8,
    },
    entryCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: C.bgCard,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: C.border,
    },
    entryIcon: {
      width: 42,
      height: 42,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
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
      fontSize: 12,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    entryId: {
      fontSize: 12,
      fontFamily: Fonts.label,
      color: C.textMuted,
    },
    entryRight: {
      alignItems: 'flex-end',
      gap: 6,
    },
    healthBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 20,
    },
    healthDot: {
      width: 5,
      height: 5,
      borderRadius: 3,
    },
    healthText: {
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
      textAlign: 'center',
    },
  });
}
