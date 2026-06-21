import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
    Login:    undefined;
    Register: undefined;
    SetupPIN: {
        formData: {
            email: string;
            username: string;
            firstName: string;
            middleName?: string;
            surname: string;
            masterPassword: string;
        };
    };
    App:      undefined;
}

export type VaultStackParamList = {
    VaultHome:      undefined;
    EntryDetail:    { entryId: string };
    AddEntry:       undefined;
    EditEntry:      { entryId: string };
}

export type SettingsStackParamList = {
    SettingsHome:  undefined;
    PrivacyPolicy: undefined;
    HelpSupport:   undefined;
}

export type AppTabParamList = {
    Dashboard:  undefined;
    Vault:      NavigatorScreenParams<VaultStackParamList>;
    Generator:  undefined;
    Reminders:  undefined;
    Settings:   NavigatorScreenParams<SettingsStackParamList>;
}
