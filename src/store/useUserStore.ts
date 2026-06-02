import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
    id: string;
    publicId: string;
    email: string;
    username: string;
    firstName: string;
    middleName?: string;
    surname: string;
    avatarUrl?: string;
}

interface UserStore {
    user: User | null;
    setUser: (user: User) => Promise<void>;
    clearUser: () => Promise<void>;
    loadUser: () => Promise<void>;
}

export const useUserStore = create<UserStore>((set) => ({
    user: null,
    setUser: async (user) => {
        set({ user });
        await AsyncStorage.setItem('vault_user', JSON.stringify(user));
    },

    clearUser: async () => {
        set({ user: null });
        await AsyncStorage.removeItem('vault_user');
    },

    loadUser: async () => {
        const stored = await AsyncStorage.getItem('vault_user');
        if (stored) {
            set({ user: JSON.parse(stored) });
        }
    }
}));