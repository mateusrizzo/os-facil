import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import type { Database } from './database.types';
import { getStorage, storageReady } from './storage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!url || !key) {
  throw new Error(
    'Faltam EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_KEY no .env. Veja o .env.example.',
  );
}

const secureStoreOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

const tokenStorage: SupportedStorage = {
  getItem: (name) => SecureStore.getItemAsync(name, secureStoreOptions),
  setItem: (name, value) => SecureStore.setItemAsync(name, value, secureStoreOptions),
  removeItem: (name) => SecureStore.deleteItemAsync(name, secureStoreOptions),
};

// O usuário vai no MMKV cifrado: passa do limite de ~2KB do Keychain no iOS.
const userStorage: SupportedStorage = {
  getItem: async (name) => {
    await storageReady;
    return getStorage().getString(name) ?? null;
  },
  setItem: async (name, value) => {
    await storageReady;
    getStorage().set(name, value);
  },
  removeItem: async (name) => {
    await storageReady;
    getStorage().remove(name);
  },
};

export const supabase = createClient<Database>(url, key, {
  auth: {
    storage: tokenStorage,
    userStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

// Pausa a renovação do token em segundo plano, como recomenda a doc do Supabase.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
