import React from 'react';
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { AppTabParamList, VaultStackParamList, SettingsStackParamList } from "./types";
import { Ionicons } from '@expo/vector-icons';
import { useThemeStore } from '../store/useThemeStore';
import { useVaultStore } from '../store/useVaultStore';
import DashboardScreen from '../../screens/dashboard/DashboardScreen';
import VaultScreen from '../../screens/vault/VaultScreen';
import GeneratorScreen from '../../screens/generator/GeneratorScreen';
import RemindersScreen from '../../screens/reminders/RemindersScreen';
import SettingsScreen from '../../screens/settings/SettingsScreen';
import PrivacyPolicyScreen from '../../screens/settings/PrivacyPolicyScreen';
import HelpSupportScreen from '../../screens/settings/HelpSupportScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AddEntryScreen from '../../screens/vault/AddEntryScreen';
import EntryDetailScreen from '../../screens/vault/EntryDetailScreen';
import EditEntryScreen from '../../screens/vault/EditEntryScreen';

const VaultStack    = createNativeStackNavigator<VaultStackParamList>();
const SettingsStack = createNativeStackNavigator<SettingsStackParamList>();

function SettingsNavigator() {
    return (
        <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
            <SettingsStack.Screen name="SettingsHome"  component={SettingsScreen} />
            <SettingsStack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
            <SettingsStack.Screen name="HelpSupport"   component={HelpSupportScreen} />
        </SettingsStack.Navigator>
    );
}

function VaultNavigator() {
    return (
        <VaultStack.Navigator screenOptions={{ headerShown: false }}>
            <VaultStack.Screen name="VaultHome" component={VaultScreen} />
            <VaultStack.Screen name="AddEntry" component={AddEntryScreen} />
            <VaultStack.Screen name="EntryDetail" component={EntryDetailScreen} />
            <VaultStack.Screen name="EditEntry" component={EditEntryScreen} />
        </VaultStack.Navigator>
    )
}

const Tab = createBottomTabNavigator<AppTabParamList>();

export default function AppNavigator() {
    const overdueCount = useVaultStore(s => s.overdueCount);
    const Colors = useThemeStore(s => s.colors);
    return (
        <Tab.Navigator
            screenOptions={({ route }) => ({
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: Colors.bgCard,
                    borderTopColor: Colors.border,
                    height: 60,
                    paddingBottom: 8,
                },
                tabBarActiveTintColor: Colors.accentLight,
                tabBarInactiveTintColor: Colors.textMuted,
                tabBarLabelStyle: {
                    fontSize: 10,
                    fontWeight: '500',
                },
                tabBarIcon: ({ color, size }) => {
                    const icons: Record<string, string> = {
                        Dashboard: 'grid-outline',
                        Vault: 'lock-closed-outline',
                        Generator: 'key-outline',
                        Reminders: 'notifications-outline',
                        Settings: 'settings-outline',
                    };
                    return <Ionicons name={icons[route.name] as any} size={size} color={color}/>
                }
            })}
        >
            <Tab.Screen name="Dashboard" component={DashboardScreen}/>
            <Tab.Screen name="Vault" component={VaultNavigator}/>
            <Tab.Screen name="Generator" component={GeneratorScreen}/>
            <Tab.Screen
                name="Reminders"
                component={RemindersScreen}
                options={{ tabBarBadge: overdueCount > 0 ? overdueCount : undefined }}
            />
            <Tab.Screen name="Settings" component={SettingsNavigator}/>
        </Tab.Navigator>
    )
}
