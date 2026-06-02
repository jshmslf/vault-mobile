import { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
    Login:    undefined;
    Register: undefined;
    App:      undefined;
}

export type VaultStackParamList = {
    VaultHome:      undefined;
    EntryDetail:    { entryId: string };
    AddEntry:       undefined;
    EditEntry:      { entryId: string };
}

export type AppTabParamList = {
    Dashboard:  undefined;
    Vault:      NavigatorScreenParams<VaultStackParamList>;
    Generator:  undefined;
    Reminders:  undefined;
    Settings:   undefined;
}
