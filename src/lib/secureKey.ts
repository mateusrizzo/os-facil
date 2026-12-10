import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const KEY_NAME = 'osfacil-mmkv-key';

const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

// 24 bytes em base64 = 32 caracteres, o máximo do MMKV com AES-256.
const KEY_BYTES = 24;
export const KEY_LENGTH = 32;

export type EncryptionKey = {
  key: string;
  created: boolean;
};

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

export function isValidKey(key: string | null): key is string {
  return key !== null && key.length === KEY_LENGTH;
}

// Keystore invalidado no Android: trata como chave perdida em vez de derrubar o app.
async function readStoredKey(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY_NAME, SECURE_STORE_OPTIONS);
  } catch {
    return null;
  }
}

export async function getOrCreateEncryptionKey(): Promise<EncryptionKey> {
  const stored = await readStoredKey();
  if (isValidKey(stored)) {
    return { key: stored, created: false };
  }

  const key = toBase64(Crypto.getRandomBytes(KEY_BYTES));
  await SecureStore.setItemAsync(KEY_NAME, key, SECURE_STORE_OPTIONS);
  return { key, created: true };
}
