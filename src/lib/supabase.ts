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

// Guarda só os tokens (access e refresh), no Keychain ou Keystore.
const tokenStorage: SupportedStorage = {
  getItem: (name) => SecureStore.getItemAsync(name, secureStoreOptions),
  setItem: (name, value) => SecureStore.setItemAsync(name, value, secureStoreOptions),
  removeItem: (name) => SecureStore.deleteItemAsync(name, secureStoreOptions),
};

// Guarda o objeto do usuário no MMKV cifrado. Fica fora do SecureStore porque é
// maior que o limite de cerca de 2KB por item do Keychain no iOS.
// Espera o MMKV abrir, porque o cliente lê a sessão assim que é criado.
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

// Fora do navegador o supabase-js renova o token o tempo todo. Pausa com o app
// em segundo plano e volta quando ele reabre, como recomenda a doc do Supabase.
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
