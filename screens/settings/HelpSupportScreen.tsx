import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import Toast from 'react-native-toast-message';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useThemeStore } from '../../src/store/useThemeStore';

const CONTACT_EMAIL = 'nachtgrey@proton.me';

const FAQS = [
  {
    q: 'How do I reset my App PIN?',
    a: 'Go to Settings → Security → Change App PIN. You\'ll need to enter your current PIN first, then set a new 4-digit PIN.',
  },
  {
    q: 'What if I forget my master password?',
    a: 'Your master password cannot be recovered — it is never stored in plaintext. If you forget it, you will need to create a new account. We recommend storing it somewhere safe outside the app.',
  },
  {
    q: 'How is my data stored?',
    a: 'Your vault entries are encrypted before being stored on our servers. Your App PIN is hashed and stored only on your device. Your master password is never stored in plaintext — only a one-way hash is kept for login verification.',
  },
  {
    q: 'Can I export my vault data?',
    a: 'Yes. Go to Settings → Vault → Export Vault to download a copy of your entries. Keep this file safe as it may contain sensitive information.',
  },
  {
    q: 'How do I delete my account?',
    a: `Send us an email at ${CONTACT_EMAIL} with the subject "Account Deletion Request". We will process your request and delete all associated data within 14 days.`,
  },
  {
    q: 'What is the logo next to my vault entries?',
    a: 'Vault uses logo.dev to automatically display website logos. When you add a website domain to an entry, the app fetches the corresponding logo. No credentials are shared with logo.dev.',
  },
];

export default function HelpSupportScreen() {
  const navigation = useNavigation();
  const Colors     = useThemeStore(s => s.colors);
  const styles     = useMemo(() => makeStyles(Colors), [Colors]);

  async function copyEmail() {
    await Clipboard.setStringAsync(CONTACT_EMAIL);
    Toast.show({ type: 'success', text1: 'Copied!', text2: 'Email address copied to clipboard' });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      {/* header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* hero */}
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="chatbubble-ellipses-outline" size={34} color={Colors.accentLight} />
          </View>
          <Text style={styles.heroTitle}>Need help?</Text>
          <Text style={styles.heroSub}>
            We're here to assist. Reach out via email or check the FAQ below.
          </Text>
        </View>

        {/* contact card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>CONTACT US</Text>
          <View style={styles.emailRow}>
            <Ionicons name="mail-outline" size={18} color={Colors.accentLight} />
            <Text style={styles.emailText}>{CONTACT_EMAIL}</Text>
            <TouchableOpacity style={styles.copyBtn} onPress={copyEmail} activeOpacity={0.7}>
              <Ionicons name="copy-outline" size={16} color={Colors.accentLight} />
              <Text style={styles.copyText}>Copy</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.replyNote}>We typically reply within 1–2 business days.</Text>
        </View>

        {/* FAQ */}
        <Text style={styles.faqLabel}>FREQUENTLY ASKED QUESTIONS</Text>

        {FAQS.map((faq, i) => (
          <View key={i} style={styles.faqCard}>
            <View style={styles.faqQuestion}>
              <Ionicons name="help-circle-outline" size={18} color={Colors.accentLight} style={{ marginTop: 1 }} />
              <Text style={styles.faqQ}>{faq.q}</Text>
            </View>
            <Text style={styles.faqA}>{faq.a}</Text>
          </View>
        ))}

        <View style={{ height: 32 }} />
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
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    backBtn: {
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: 17,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
    },
    content: {
      padding: 20,
      gap: 16,
    },
    hero: {
      alignItems: 'center',
      paddingVertical: 16,
      gap: 10,
    },
    heroIcon: {
      width: 72,
      height: 72,
      borderRadius: 22,
      backgroundColor: C.accentMuted,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: C.accent + '40',
    },
    heroTitle: {
      fontSize: 22,
      fontFamily: Fonts.headline,
      color: C.text,
    },
    heroSub: {
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.textMuted,
      textAlign: 'center',
      lineHeight: 20,
    },
    card: {
      backgroundColor: C.bgCard,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: C.border,
      gap: 10,
    },
    cardLabel: {
      fontSize: 10,
      fontFamily: Fonts.labelMedium,
      color: C.textMuted,
      letterSpacing: 1,
    },
    emailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    emailText: {
      fontSize: 15,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
      flex: 1,
    },
    copyBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: C.accentMuted,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    copyText: {
      fontSize: 12,
      fontFamily: Fonts.labelMedium,
      color: C.accentLight,
    },
    replyNote: {
      fontSize: 12,
      fontFamily: Fonts.body,
      color: C.textMuted,
    },
    faqLabel: {
      fontSize: 10,
      fontFamily: Fonts.labelMedium,
      color: C.textMuted,
      letterSpacing: 1,
      marginTop: 4,
    },
    faqCard: {
      backgroundColor: C.bgCard,
      borderRadius: 14,
      padding: 16,
      borderWidth: 1,
      borderColor: C.border,
      gap: 8,
    },
    faqQuestion: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
    },
    faqQ: {
      fontSize: 14,
      fontFamily: Fonts.bodyMedium,
      color: C.text,
      flex: 1,
      lineHeight: 20,
    },
    faqA: {
      fontSize: 13,
      fontFamily: Fonts.body,
      color: C.textSub,
      lineHeight: 20,
      paddingLeft: 26,
    },
  });
}
