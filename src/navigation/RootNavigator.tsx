import React from 'react';
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { RootStackParamList } from "./types";
import { useUserStore } from '../store/useUserStore';
import AppNavigator from './AppNavigator';
import RegisterScreen from '../../screens/auth/RegisterScreen';
import LoginScreen from '../../screens/auth/LoginScreen';
import SetupPINScreen from '../../screens/auth/SetupPINScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
    const user = useUserStore(state => state.user);

    return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
            {user ? (
                <Stack.Screen name="App" component={AppNavigator} />
            ) : (
                <>
                    <Stack.Screen name="Login" component={LoginScreen}/>
                    <Stack.Screen name="Register" component={RegisterScreen}/>
                    <Stack.Screen name="SetupPIN" component={SetupPINScreen}/>
                </>
            )}
        </Stack.Navigator>
    )
}