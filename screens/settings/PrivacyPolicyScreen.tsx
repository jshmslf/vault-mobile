import React, { useMemo } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ColorPalette } from '../../src/constants/colors';
import { Fonts } from '../../src/constants/typography';
import { useThemeStore } from '../../src/store/useThemeStore';

const EFFECTIVE_DATE = 'June 3, 2025';
const CONTACT_EMAIL  = 'nachtgrey@proton.me';

const SECTIONS = [
  {
    title: '1. Introduction',
    body: `Vault is a personal password manager app that helps you securely store and manage your credentials. This Privacy Policy explains what information we collect, how we use it, and how we protect it.\n\nBy using Vault, you agree to the practices described in this policy. If you do not agree, please discontinue use of the app.`,
  },
  {
    title: '2. Information We Collect',
    body: `Account information: When you register, we collect your email address, username, first name, middle name (optional), and surname. This information is stored on our servers to identify your account.\n\nVault entries: The credentials you store in Vault (website names, usernames, passwords, notes, and categories) are encrypted before being stored on our servers. We cannot read your vault entries.\n\nApp PIN: Your 4-digit App PIN is hashed using bcrypt and stored locally on your device only. It is never transmitted to our servers.\n\nMaster password: Your master password is never stored in plaintext. Only a bcrypt hash is stored on our servers for authentication purposes.`,
  },
  {
    title: '3. How We Use Your Information',
    body: `We use your information solely to provide the Vault service:\n\n• To authenticate your identity when you log in\n• To store and retrieve your encrypted vault entries\n• To associate your entries with your account\n\nWe do not sell, trade, rent, or otherwise share your personal information with third parties for marketing or commercial purposes.`,
  },
  {
    title: '4. Data Security',
    body: `We take the security of your data seriously:\n\n• Vault entries are encrypted at rest using AES-256 encryption before storage\n• Your master password is never stored — only a one-way bcrypt hash\n• Your App PIN is hashed with bcrypt and never leaves your device\n• All communication between the app and our servers uses HTTPS\n• We do not have the ability to read your passwords or vault entries`,
  },
  {
    title: '5. Third-Party Services',
    body: `Vault uses logo.dev to display website logos in the app. When you search for or view a logo, the website domain name is sent to logo.dev's servers to fetch the corresponding logo image. No credentials, passwords, or personal account information are ever shared with logo.dev.\n\nPlease refer to logo.dev's own privacy policy for information on how they handle domain name requests.`,
  },
  {
    title: '6. Data Retention',
    body: `Your data is retained for as long as your account is active. If you wish to delete your account and all associated data, please contact us at ${CONTACT_EMAIL} and we will process your request within 14 days.`,
  },
  {
    title: '7. Your Rights',
    body: `You have the right to:\n\n• Access the data we hold about you\n• Request correction of inaccurate data\n• Request deletion of your account and data\n• Export your vault data at any time from the Settings screen\n\nTo exercise any of these rights, contact us at ${CONTACT_EMAIL}.`,
  },
  {
    title: '8. Children\'s Privacy',
    body: `Vault is not intended for use by children under the age of 13. We do not knowingly collect personal information from children. If you believe a child has provided us with personal information, please contact us and we will delete it.`,
  },
  {
    title: '9. Changes to This Policy',
    body: `We may update this Privacy Policy from time to time. When we do, we will revise the effective date at the top of this page. Continued use of the app after changes are posted constitutes your acceptance of the revised policy.`,
  },
  {
    title: '10. Contact Us',
    body: `If you have any questions or concerns about this Privacy Policy or how we handle your data, please reach out:\n\nEmail: ${CONTACT_EMAIL}`,
  },
];

export default function PrivacyPolicyScreen() {
  const navigation = useNavigation();
  const Colors     = useThemeStore(s => s.colors);
  const styles     = useMemo(() => makeStyles(Colors), [Colors]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      {/* header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy Policy</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.effectiveDate}>Effective: {EFFECTIVE_DATE}</Text>

        {SECTIONS.map((section, i) => (
          <View key={i} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionBody}>{section.body}</Text>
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
      gap: 20,
    },
    effectiveDate: {
      fontSize: 12,
      fontFamily: Fonts.body,
      color: C.textMuted,
      marginBottom: 4,
    },
    section: {
      gap: 8,
    },
    sectionTitle: {
      fontSize: 15,
      fontFamily: Fonts.bodyMedium,
      color: C.accentLight,
    },
    sectionBody: {
      fontSize: 14,
      fontFamily: Fonts.body,
      color: C.textSub,
      lineHeight: 22,
    },
  });
}
