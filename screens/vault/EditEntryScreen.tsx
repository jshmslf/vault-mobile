import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator,
  KeyboardAvoidingView, Platform, Switch, Image, Modal, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useUserStore } from '../../src/store/useUserStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import client from '../../src/api/client';
import { VaultStackParamList } from '../../src/navigation/types';
import { LOGO_DEV_KEY } from '../../src/constants/keys';
import { generatePassword } from '../../src/utils/generatePassword';
import { useMPINStore } from '../../src/store/useMPINStore';
import SkeletonBox from '../../src/components/SkeletonBox';

function getStrength(p: string): 'weak' | 'medium' | 'strong' {
  if (p.length === 0) return 'weak';
  let score = 0;
  if (p.length >= 8)           score++;
  if (p.length >= 12)          score++;
  if (/[A-Z]/.test(p))         score++;
  if (/[0-9]/.test(p))         score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  if (score <= 2) return 'weak';
  if (score <= 3) return 'medium';
  return 'strong';
}

type Nav   = NativeStackNavigationProp<VaultStackParamList>;
type Route = RouteProp<VaultStackParamList, 'EditEntry'>;
type SecretType  = 'password' | 'pin' | 'text';
type LabelPreset = 'Username' | 'Email' | 'Account Number' | 'Custom';

interface IdentifierRow {
  id:          string;
  preset:      LabelPreset;
  customLabel: string;
  value:       string;
}

interface Category {
  id: string;
  name: string;
  color: string | null;
}

interface LogoResult {
  name: string;
  domain: string;
}

const LABEL_PRESETS: LabelPreset[] = ['Username', 'Email', 'Account Number', 'Custom'];
const SECRET_TYPES: { key: SecretType; label: string }[] = [
  { key: 'password', label: 'Password' },
  { key: 'pin',      label: 'PIN' },
  { key: 'text',     label: 'Text' },
];

function makeIdentifier(): IdentifierRow {
  return { id: Math.random().toString(36).slice(2), preset: 'Username', customLabel: '', value: '' };
}

function resolveLabel(row: IdentifierRow): string {
  return row.preset === 'Custom' ? (row.customLabel || 'Custom') : row.preset;
}

function labelToRow(label: string, value: string): IdentifierRow {
  const knownPresets: LabelPreset[] = ['Username', 'Email', 'Account Number'];
  const preset = knownPresets.includes(label as LabelPreset) ? (label as LabelPreset) : 'Custom';
  return {
    id:          Math.random().toString(36).slice(2),
    preset,
    customLabel: preset === 'Custom' ? label : '',
    value,
  };
}

export default function EditEntryScreen() {
  const navigation = useNavigation<Nav>();
  const route      = useRoute<Route>();
  const user       = useUserStore(s => s.user);
  const Colors     = useThemeStore(s => s.colors);
  const styles     = useMemo(() => makeStyles(Colors), [Colors]);
  const { mpinSet, verifyMPIN } = useMPINStore();
  const { entryId } = route.params;

  const [dataLoading,     setDataLoading]     = useState(true);
  const [saving,          setSaving]          = useState(false);
  const [saveMPINVisible, setSaveMPINVisible] = useState(false);
  const [saveMPINInput,   setSaveMPINInput]   = useState('');
  const [saveMPINError,   setSaveMPINError]   = useState(false);
  const saveMPINShake = useRef(new Animated.Value(0)).current;
  const [categories,      setCategories]      = useState<Category[]>([]);
  const [identifiers,     setIdentifiers]     = useState<IdentifierRow[]>([makeIdentifier()]);
  const [secretType,      setSecretType]      = useState<SecretType>('password');
  const [secret,          setSecret]          = useState('');
  const [showSecret,      setShowSecret]      = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [logoDomain,         setLogoDomain]         = useState<string | null>(null);
  const [logoModalVisible,   setLogoModalVisible]   = useState(false);
  const [logoQuery,          setLogoQuery]          = useState('');
  const [logoResults,        setLogoResults]        = useState<LogoResult[]>([]);
  const [logoModalSearching, setLogoModalSearching] = useState(false);

  const [form, setForm] = useState({
    name:       '',
    categoryId: '',
    websiteUrl: '',
    notes:      '',
    isFavorite: false,
  });

  function updateForm(field: keyof typeof form, value: string | boolean) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function updateIdentifier(id: string, patch: Partial<IdentifierRow>) {
    setIdentifiers(rows => rows.map(r => r.id === id ? { ...r, ...patch } : r));
  }

  function addIdentifier() {
    setIdentifiers(rows => [...rows, makeIdentifier()]);
  }

  function removeIdentifier(id: string) {
    setIdentifiers(rows => rows.filter(r => r.id !== id));
  }

  useEffect(() => {
    async function loadEntry() {
      try {
        const [entryRes, catsRes] = await Promise.all([
          client.get(`/vault/entries/${entryId}`),
          client.get(`/vault/categories?userId=${user?.id}`),
        ]);

        const { entry, credentials } = entryRes.data;
        const cred = credentials[0];

        setForm({
          name:       entry.name        || '',
          categoryId: entry.categoryId  || '',
          websiteUrl: entry.websiteUrl  || '',
          notes:      entry.notes       || '',
          isFavorite: entry.isFavorite  || false,
        });

        if (entry.logoDomain) {
          setLogoDomain(entry.logoDomain);
        }

        if (cred) {
          setSecretType((cred.credType as SecretType) || 'password');
          setSecret(cred.password || '');

          let rows: IdentifierRow[] = [];
          if (cred.credIdentifiers) {
            try {
              const parsed: { label: string; value: string }[] = JSON.parse(cred.credIdentifiers);
              rows = parsed.map(p => labelToRow(p.label, p.value));
            } catch {}
          }
          if (rows.length === 0 && (cred.credEmail || cred.credUsername)) {
            rows = [labelToRow(
              cred.credEmail ? 'Email' : 'Username',
              cred.credEmail || cred.credUsername || '',
            )];
          }
          if (rows.length > 0) setIdentifiers(rows);
        }

        setCategories(catsRes.data.categories);
      } catch {
        Toast.show({ type: 'error', text1: 'Failed to load entry' });
      } finally {
        setDataLoading(false);
      }
    }

    loadEntry();
  }, [entryId]);

  useEffect(() => {
    const q = logoQuery.trim();
    if (q.length < 2) { setLogoResults([]); setLogoModalSearching(false); return; }
    setLogoModalSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await client.get(`/vault/logo-search?q=${encodeURIComponent(q)}`);
        setLogoResults(data.results || []);
      } catch (err: any) {
        const msg = err?.message || err?.response?.data?.error || 'Unknown error';
        Toast.show({ type: 'error', text1: 'Logo search failed', text2: msg });
      } finally { setLogoModalSearching(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [logoQuery]);

  function handleSavePINDigit(digit: string) {
    if (saveMPINInput.length >= 4) return;
    const newInput = saveMPINInput + digit;
    setSaveMPINInput(newInput);
    if (newInput.length < 4) return;

    verifyMPIN(newInput).then(ok => {
      if (ok) {
        setSaveMPINVisible(false);
        setSaveMPINInput('');
        doSave();
      } else {
        setSaveMPINError(true);
        setSaveMPINInput('');
        Animated.sequence([
          Animated.timing(saveMPINShake, { toValue: 10,  duration: 70, useNativeDriver: true }),
          Animated.timing(saveMPINShake, { toValue: -10, duration: 70, useNativeDriver: true }),
          Animated.timing(saveMPINShake, { toValue: 8,   duration: 70, useNativeDriver: true }),
          Animated.timing(saveMPINShake, { toValue: 0,   duration: 70, useNativeDriver: true }),
        ]).start(() => setTimeout(() => setSaveMPINError(false), 120));
      }
    });
  }

  function handleSave() {
    if (!form.name.trim()) {
      Toast.show({ type: 'error', text1: 'Name is required' });
      return;
    }
    if (!secret.trim()) {
      const label = secretType === 'pin' ? 'PIN' : secretType === 'text' ? 'Text' : 'Password';
      Toast.show({ type: 'error', text1: `${label} is required` });
      return;
    }

    if (passwordChanged && mpinSet) {
      setSaveMPINInput('');
      setSaveMPINError(false);
      setSaveMPINVisible(true);
      return;
    }

    doSave();
  }

  async function doSave() {
    try {
      setSaving(true);

      await client.patch(`/vault/entries/${entryId}`, {
        name:        form.name.trim(),
        categoryId:  form.categoryId || null,
        websiteUrl:  form.websiteUrl.trim() || null,
        notes:       form.notes.trim() || null,
        isFavorite:  form.isFavorite,
        logoDomain:  logoDomain || null,
        secretType,
        identifiers: identifiers
          .filter(r => r.value.trim())
          .map(r => ({ label: resolveLabel(r), value: r.value.trim() })),
        ...(passwordChanged ? { password: secret } : {}),
      });

      Toast.show({ type: 'success', text1: 'Entry updated!', text2: `${form.name} saved` });
      navigation.goBack();
    } catch (err: any) {
      const message = err.response?.data?.error || 'Failed to update entry';
      Toast.show({ type: 'error', text1: 'Error', text2: message });
    } finally {
      setSaving(false);
    }
  }

  if (dataLoading) return <EditEntrySkeleton />;

  return (
    <>
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >

        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Entry</Text>
          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving
              ? <ActivityIndicator size="small" color={Colors.white} />
              : <Text style={styles.saveBtnText}>Save</Text>
            }
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* Logo picker + Entry Name */}
          <View style={styles.logoRow}>
            <TouchableOpacity
              style={[
                styles.logoPreview,
                logoDomain && { backgroundColor: 'transparent', borderColor: 'transparent' },
              ]}
              onPress={() => { setLogoQuery(''); setLogoResults([]); setLogoModalVisible(true); }}
              activeOpacity={0.75}
            >
              {logoDomain ? (
                <Image
                  source={{ uri: `https://img.logo.dev/${logoDomain}?token=${LOGO_DEV_KEY}&format=png&size=112` }}
                  style={styles.logoImage}
                  resizeMode="cover"
                />
              ) : (
                <>
                  <Ionicons name="image-outline" size={22} color={Colors.accentLight} />
                  <Text style={styles.logoPickHint}>Logo</Text>
                </>
              )}
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Name <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. GCash, Netflix"
                placeholderTextColor={Colors.textMuted}
                value={form.name}
                onChangeText={v => updateForm('name', v)}
              />
            </View>
          </View>

          {logoDomain && (
            <TouchableOpacity
              style={styles.clearLogoBtn}
              onPress={() => setLogoDomain(null)}
            >
              <Ionicons name="close-circle-outline" size={14} color={Colors.textMuted} />
              <Text style={styles.clearLogoText}>Remove logo</Text>
            </TouchableOpacity>
          )}

          {/* Category */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              <TouchableOpacity
                style={[styles.chip, form.categoryId === '' && styles.chipActive]}
                onPress={() => updateForm('categoryId', '')}
              >
                <Text style={[styles.chipText, form.categoryId === '' && styles.chipTextActive]}>None</Text>
              </TouchableOpacity>
              {categories.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.chip, form.categoryId === cat.id && styles.chipActive]}
                  onPress={() => updateForm('categoryId', cat.id)}
                >
                  <Text style={[styles.chipText, form.categoryId === cat.id && styles.chipTextActive]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Identifiers */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Identifiers</Text>
            <View style={styles.dividerLine} />
          </View>

          {identifiers.map((row, idx) => (
            <View key={row.id} style={styles.identifierCard}>

              <View style={styles.identifierHeader}>
                <Text style={styles.identifierNum}>Field {idx + 1}</Text>
                {identifiers.length > 1 && (
                  <TouchableOpacity onPress={() => removeIdentifier(row.id)}>
                    <Ionicons name="trash-outline" size={15} color={Colors.danger} />
                  </TouchableOpacity>
                )}
              </View>

              <Text style={styles.label}>Label</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chipRow, { marginBottom: 8 }]}>
                {LABEL_PRESETS.map(p => (
                  <TouchableOpacity
                    key={p}
                    style={[styles.chip, row.preset === p && styles.chipActive]}
                    onPress={() => updateIdentifier(row.id, { preset: p })}
                  >
                    <Text style={[styles.chipText, row.preset === p && styles.chipTextActive]}>{p}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {row.preset === 'Custom' && (
                <TextInput
                  style={[styles.input, { marginBottom: 8 }]}
                  placeholder="Type custom label..."
                  placeholderTextColor={Colors.textMuted}
                  value={row.customLabel}
                  onChangeText={v => updateIdentifier(row.id, { customLabel: v })}
                />
              )}

              <Text style={styles.label}>{resolveLabel(row)}</Text>
              <TextInput
                style={styles.input}
                placeholder={
                  row.preset === 'Email'          ? 'you@example.com' :
                  row.preset === 'Account Number' ? 'e.g. 1234567890' :
                  row.preset === 'Custom'         ? 'Enter value'     : 'username'
                }
                placeholderTextColor={Colors.textMuted}
                autoCapitalize={row.preset === 'Email' ? 'none' : 'sentences'}
                keyboardType={row.preset === 'Email' ? 'email-address' : 'default'}
                value={row.value}
                onChangeText={v => updateIdentifier(row.id, { value: v })}
              />

            </View>
          ))}

          <TouchableOpacity style={styles.addIdentifierBtn} onPress={addIdentifier}>
            <Ionicons name="add-circle-outline" size={17} color={Colors.accentLight} />
            <Text style={styles.addIdentifierText}>Add another identifier</Text>
          </TouchableOpacity>

          {/* Secret */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Secret</Text>
            <View style={styles.dividerLine} />
          </View>

          <Text style={styles.label}>Type</Text>
          <View style={[styles.chipRow, { marginBottom: 14 }]}>
            {SECRET_TYPES.map(t => (
              <TouchableOpacity
                key={t.key}
                style={[styles.chip, secretType === t.key && styles.chipActive]}
                onPress={() => setSecretType(t.key)}
              >
                <Text style={[styles.chipText, secretType === t.key && styles.chipTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              {secretType === 'pin' ? 'PIN' : secretType === 'text' ? 'Text' : 'Password'}
              {' '}<Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0, borderRadius: 0 }]}
                placeholder={secretType === 'pin' ? 'Enter PIN' : secretType === 'text' ? 'Enter text' : 'Enter password'}
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!showSecret && secretType !== 'text'}
                keyboardType={secretType === 'pin' ? 'numeric' : 'default'}
                value={secret}
                onChangeText={v => { setSecret(v); setPasswordChanged(true); }}
              />
              {secretType !== 'text' && (
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowSecret(s => !s)}>
                  <Ionicons name={showSecret ? 'eye-off' : 'eye'} size={18} color={Colors.textMuted} />
                </TouchableOpacity>
              )}
            </View>

            {secretType === 'password' && secret.length > 0 && (() => {
              const strength = getStrength(secret);
              const strengthColor =
                strength === 'strong' ? Colors.success :
                strength === 'medium' ? Colors.warning : Colors.danger;
              const strengthLabel =
                strength === 'strong' ? 'Strong' :
                strength === 'medium' ? 'Medium' : 'Weak';
              return (
                <>
                  <View style={styles.strengthRow}>
                    <View style={styles.strengthBars}>
                      {[0, 1, 2].map(i => (
                        <View key={i} style={[
                          styles.strengthBar,
                          { backgroundColor:
                              (strength === 'strong' && i <= 2) ||
                              (strength === 'medium' && i <= 1) ||
                              (strength === 'weak'   && i === 0)
                                ? strengthColor : Colors.border }
                        ]} />
                      ))}
                    </View>
                    <Text style={[styles.strengthLabel, { color: strengthColor }]}>{strengthLabel}</Text>
                  </View>
                  {strength !== 'strong' && (
                    <TouchableOpacity
                      style={styles.suggestBtn}
                      onPress={() => {
                        const pw = generatePassword({ length: 16, uppercase: true, numbers: true, symbols: true, noAmbiguous: true });
                        setSecret(pw);
                        setPasswordChanged(true);
                        setShowSecret(true);
                      }}
                    >
                      <Ionicons name="sparkles-outline" size={13} color={Colors.accentLight} />
                      <Text style={styles.suggestBtnText}>Generate strong password</Text>
                    </TouchableOpacity>
                  )}
                </>
              );
            })()}
          </View>

          {/* Optional */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Optional</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Website URL</Text>
            <TextInput
              style={styles.input}
              placeholder="https://facebook.com"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              keyboardType="url"
              value={form.websiteUrl}
              onChangeText={v => updateForm('websiteUrl', v)}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textarea]}
              placeholder="Any additional notes..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={4}
              value={form.notes}
              onChangeText={v => updateForm('notes', v)}
            />
          </View>

          <View style={styles.toggleRow}>
            <View>
              <Text style={styles.toggleLabel}>Mark as Favorite</Text>
              <Text style={styles.toggleSub}>Favorites always appear at the top</Text>
            </View>
            <Switch
              value={form.isFavorite}
              onValueChange={v => updateForm('isFavorite', v)}
              trackColor={{ false: Colors.bgInput, true: Colors.accent }}
              thumbColor={Colors.white}
            />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Logo search modal */}
      <Modal
        visible={logoModalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setLogoModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
        <View style={styles.logoModalOverlay}>
          <View style={styles.logoModalCard}>
            <View style={styles.logoModalHeader}>
              <Text style={styles.logoModalTitle}>Choose a Logo</Text>
              <TouchableOpacity onPress={() => setLogoModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.logoModalSearch}>
              <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.logoModalInput}
                placeholder="Search brand name..."
                placeholderTextColor={Colors.textMuted}
                value={logoQuery}
                onChangeText={setLogoQuery}
                autoFocus
                autoCapitalize="none"
              />
              {logoModalSearching && <ActivityIndicator size="small" color={Colors.accentLight} />}
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" style={styles.logoModalResults}>
              {logoResults.map(r => (
                <TouchableOpacity
                  key={r.domain}
                  style={styles.logoResultRow}
                  onPress={() => { setLogoDomain(r.domain); setLogoModalVisible(false); }}
                >
                  <Image
                    source={{ uri: `https://img.logo.dev/${r.domain}?token=${LOGO_DEV_KEY}&format=png&size=64` }}
                    style={styles.logoResultImg}
                    resizeMode="cover"
                  />
                  <View style={styles.logoResultInfo}>
                    <Text style={styles.logoResultName}>{r.name}</Text>
                    <Text style={styles.logoResultDomain}>{r.domain}</Text>
                  </View>
                  {logoDomain === r.domain && (
                    <Ionicons name="checkmark-circle" size={18} color={Colors.accent} />
                  )}
                </TouchableOpacity>
              ))}
              {logoQuery.length >= 2 && !logoModalSearching && logoResults.length === 0 && (
                <Text style={styles.logoNoResults}>No results found</Text>
              )}
            </ScrollView>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>

    {/* MPIN confirmation when saving a new password */}
    <Modal
      visible={saveMPINVisible}
      animationType="slide"
      transparent
      onRequestClose={() => setSaveMPINVisible(false)}
    >
      <View style={styles.saveMPINOverlay}>
        <View style={styles.saveMPINCard}>

          <View style={styles.saveMPINHeader}>
            <View>
              <Text style={styles.saveMPINTitle}>Confirm Password Change</Text>
              <Text style={styles.saveMPINSub}>Enter your App PIN to save the new password</Text>
            </View>
            <TouchableOpacity onPress={() => setSaveMPINVisible(false)}>
              <Ionicons name="close" size={22} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Animated.View style={[styles.saveMPINDots, { transform: [{ translateX: saveMPINShake }] }]}>
            {[0,1,2,3].map(i => (
              <View
                key={i}
                style={[
                  styles.saveDot,
                  i < saveMPINInput.length && (saveMPINError ? styles.saveDotError : styles.saveDotFilled),
                ]}
              />
            ))}
          </Animated.View>
          <Text style={[styles.saveMPINErr, !saveMPINError && { opacity: 0 }]}>
            Incorrect PIN
          </Text>

          <View style={styles.saveMPINNumpad}>
            {[['1','2','3'],['4','5','6'],['7','8','9'],['','0','del']].map((row, ri) => (
              <View key={ri} style={styles.saveMPINRow}>
                {row.map((key, ki) => {
                  if (key === '') return <View key={ki} style={styles.saveMPINKeyPlaceholder} />;
                  if (key === 'del') return (
                    <TouchableOpacity key={ki} style={styles.saveMPINKey}
                      onPress={() => setSaveMPINInput(p => p.slice(0, -1))} activeOpacity={0.6}>
                      <Ionicons name="backspace-outline" size={22} color={Colors.textMuted} />
                    </TouchableOpacity>
                  );
                  return (
                    <TouchableOpacity key={ki} style={styles.saveMPINKey}
                      onPress={() => handleSavePINDigit(key)}
                      activeOpacity={0.6}>
                      <Text style={styles.saveMPINKeyText}>{key}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>

        </View>
      </View>
    </Modal>

    </>
  );
}

function EditEntrySkeleton() {
  const Colors = useThemeStore(s => s.colors);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      {/* header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
        <SkeletonBox width={32} height={32} borderRadius={8} />
        <SkeletonBox width={80} height={16} borderRadius={6} />
        <SkeletonBox width={60} height={32} borderRadius={8} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} scrollEnabled={false} showsVerticalScrollIndicator={false}>
        {/* logo + name row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <SkeletonBox width={52} height={52} borderRadius={14} />
          <SkeletonBox width="75%" height={46} borderRadius={12} />
        </View>

        {/* category chips */}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[70, 90, 80].map((w, i) => (
            <SkeletonBox key={i} width={w} height={32} borderRadius={20} />
          ))}
        </View>

        {/* identifier section */}
        <SkeletonBox width="100%" height={90} borderRadius={14} />
        <SkeletonBox width="100%" height={90} borderRadius={14} />

        {/* secret section */}
        <SkeletonBox width="100%" height={120} borderRadius={14} />

        {/* optional fields */}
        <SkeletonBox width="100%" height={46} borderRadius={12} />
        <SkeletonBox width="100%" height={80} borderRadius={12} />
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(C: ColorPalette) {
  return StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    backBtn:    { padding: 4 },
    headerTitle: {
      fontSize: 17,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    saveBtn: {
      backgroundColor: C.accent,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      minWidth: 60,
      alignItems: 'center',
    },
    saveBtnText: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.white,
    },
    content: {
      padding: 20,
      paddingBottom: 48,
    },
    logoRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 14,
      marginBottom: 12,
    },
    logoPreview: {
      width: 56,
      height: 56,
      borderRadius: 16,
      backgroundColor: C.accent + '22',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: C.border,
      flexShrink: 0,
      marginBottom: 2,
    },
    logoImage: {
      width: 56,
      height: 56,
      borderRadius: 16,
    },
    logoPickHint: {
      fontSize: 9,
      fontFamily: Fonts.label,
      color: C.accentLight,
      marginTop: 2,
    },
    logoModalOverlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', paddingHorizontal: 20 },
    logoModalCard:     { backgroundColor: C.bgCard, borderRadius: 20, padding: 20, maxHeight: '75%' },
    logoModalHeader:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
    logoModalTitle:    { fontSize: 16, fontFamily: Fonts.headline, color: C.text },
    logoModalSearch:   { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.bgInput, borderRadius: 10, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
    logoModalInput:    { flex: 1, fontSize: 14, fontFamily: Fonts.body, color: C.text },
    logoModalResults:  { maxHeight: 300 },
    logoResultRow:     { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.border },
    logoResultImg:     { width: 40, height: 40, borderRadius: 10 },
    logoResultInfo:    { flex: 1 },
    logoResultName:    { fontSize: 14, fontFamily: Fonts.bodyMedium, color: C.text },
    logoResultDomain:  { fontSize: 11, fontFamily: Fonts.label, color: C.textMuted },
    logoNoResults:     { textAlign: 'center', color: C.textMuted, fontFamily: Fonts.body, fontSize: 13, marginTop: 24 },
    clearLogoBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginBottom: 10,
      alignSelf: 'flex-start',
    },
    clearLogoText: {
      fontSize: 12,
      fontFamily: Fonts.label,
      color: C.textMuted,
    },
    fieldGroup: { marginBottom: 16 },
    label: {
      fontSize: 13,
      fontFamily: Fonts.label,
      color: C.textSub,
      marginBottom: 6,
    },
    required: { color: C.danger },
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
    },
    eyeBtn: { padding: 4 },
    strengthRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
    strengthBars:   { flexDirection: 'row', gap: 4, flex: 1 },
    strengthBar:    { flex: 1, height: 3, borderRadius: 2 },
    strengthLabel:  { fontSize: 11, fontFamily: Fonts.labelMedium },
    suggestBtn:     { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6, alignSelf: 'flex-start' },
    suggestBtnText: { fontSize: 12, fontFamily: Fonts.labelMedium, color: C.accentLight },
    textarea: {
      height: 100,
      textAlignVertical: 'top',
      paddingTop: 12,
    },
    chipRow: {
      flexDirection: 'row',
      gap: 8,
      paddingVertical: 2,
      flexWrap: 'wrap',
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.bgCard,
    },
    chipActive: {
      borderColor: C.accent,
      backgroundColor: C.accentMuted,
    },
    chipText: {
      fontSize: 12,
      fontFamily: Fonts.label,
      color: C.textMuted,
    },
    chipTextActive: {
      color: C.accentLight,
      fontFamily: Fonts.labelMedium,
    },
    divider: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginVertical: 16,
    },
    dividerLine: { flex: 1, height: 1, backgroundColor: C.border },
    dividerText: {
      fontSize: 11,
      fontFamily: Fonts.labelMedium,
      color: C.textMuted,
      letterSpacing: 1,
      textTransform: 'uppercase',
    },
    identifierCard: {
      backgroundColor: C.bgCard,
      borderRadius: 14,
      padding: 14,
      borderWidth: 1,
      borderColor: C.border,
      marginBottom: 10,
    },
    identifierHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    identifierNum: {
      fontSize: 11,
      fontFamily: Fonts.labelMedium,
      color: C.accentLight,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    addIdentifierBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      justifyContent: 'center',
      paddingVertical: 11,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.accent + '50',
      backgroundColor: C.accentMuted,
      marginBottom: 4,
    },
    addIdentifierText: {
      fontSize: 13,
      fontFamily: Fonts.labelMedium,
      color: C.accentLight,
    },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: C.bgCard,
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: C.border,
      marginBottom: 16,
    },
    toggleLabel: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    toggleSub: {
      fontSize: 11,
      fontFamily: Fonts.body,
      color: C.textMuted,
      marginTop: 2,
    },
    saveMPINOverlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    saveMPINCard:         { backgroundColor: C.bgCard, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36 },
    saveMPINHeader:       { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 },
    saveMPINTitle:        { fontSize: 17, fontFamily: Fonts.headline, color: C.text },
    saveMPINSub:          { fontSize: 12, fontFamily: Fonts.body, color: C.textMuted, marginTop: 3 },
    saveMPINDots:         { flexDirection: 'row', gap: 18, justifyContent: 'center', marginBottom: 8 },
    saveDot:              { width: 15, height: 15, borderRadius: 8, borderWidth: 2, borderColor: C.accentLight, backgroundColor: 'transparent' },
    saveDotFilled:        { backgroundColor: C.accentLight, borderColor: C.accentLight },
    saveDotError:         { backgroundColor: C.danger, borderColor: C.danger },
    saveMPINErr:          { fontSize: 12, fontFamily: Fonts.body, color: C.danger, textAlign: 'center', height: 18, marginBottom: 20 },
    saveMPINNumpad:       { gap: 12, alignItems: 'center' },
    saveMPINRow:          { flexDirection: 'row', gap: 14 },
    saveMPINKey:          { width: 68, height: 68, borderRadius: 16, backgroundColor: C.bgInput, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
    saveMPINKeyPlaceholder:{ width: 68, height: 68 },
    saveMPINKeyText:      { fontSize: 22, fontFamily: Fonts.headline, color: C.text },
  });
}
