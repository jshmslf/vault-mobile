import React from 'react';
import { View, Text, Platform } from 'react-native';
import { ToastConfig } from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../store/useThemeStore';
import { Fonts } from '../constants/typography';

const shadow = Platform.OS === 'web'
  ? { boxShadow: '0 4px 12px rgba(0,0,0,0.3)' }
  : { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, elevation: 6 };

function SuccessToast({ text1, text2 }: any) {
  const Colors = useThemeStore(s => s.colors);
  return (
    <View style={[{ width: '90%', backgroundColor: Colors.bgCard, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: Colors.success }, shadow as any]}>
      <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.success + '22', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontFamily: Fonts.labelMedium, color: Colors.text }}>{text1}</Text>
        {text2 ? <Text style={{ fontSize: 11, fontFamily: Fonts.label, color: Colors.textMuted, marginTop: 2 }}>{text2}</Text> : null}
      </View>
    </View>
  );
}

function ErrorToast({ text1, text2 }: any) {
  const Colors = useThemeStore(s => s.colors);
  return (
    <View style={[{ width: '90%', backgroundColor: Colors.bgCard, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: Colors.danger }, shadow as any]}>
      <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.danger + '22', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="alert-circle" size={18} color={Colors.danger} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontFamily: Fonts.labelMedium, color: Colors.text }}>{text1}</Text>
        {text2 ? <Text style={{ fontSize: 11, fontFamily: Fonts.label, color: Colors.textMuted, marginTop: 2 }}>{text2}</Text> : null}
      </View>
    </View>
  );
}

function WarningToast({ text1, text2 }: any) {
  const Colors = useThemeStore(s => s.colors);
  return (
    <View style={[{ width: '90%', backgroundColor: Colors.bgCard, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: Colors.warning }, shadow as any]}>
      <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.warning + '22', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="warning" size={18} color={Colors.warning} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontFamily: Fonts.labelMedium, color: Colors.text }}>{text1}</Text>
        {text2 ? <Text style={{ fontSize: 11, fontFamily: Fonts.label, color: Colors.textMuted, marginTop: 2 }}>{text2}</Text> : null}
      </View>
    </View>
  );
}

function InfoToast({ text1, text2 }: any) {
  const Colors = useThemeStore(s => s.colors);
  return (
    <View style={[{ width: '90%', backgroundColor: Colors.bgCard, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: Colors.accentLight }, shadow as any]}>
      <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.accentLight + '22', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="information-circle" size={18} color={Colors.accentLight} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontFamily: Fonts.labelMedium, color: Colors.text }}>{text1}</Text>
        {text2 ? <Text style={{ fontSize: 11, fontFamily: Fonts.label, color: Colors.textMuted, marginTop: 2 }}>{text2}</Text> : null}
      </View>
    </View>
  );
}

export const toastConfig: ToastConfig = {
  success: (props) => <SuccessToast {...props} />,
  error:   (props) => <ErrorToast   {...props} />,
  warning: (props) => <WarningToast {...props} />,
  info:    (props) => <InfoToast    {...props} />,
};
