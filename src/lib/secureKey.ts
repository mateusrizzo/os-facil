import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// Nome do item no SecureStore (Keychain no iOS, Keystore no Android).
const KEY_NAME = 'osfacil-mmkv-key';

// Só pode ser lida depois do primeiro desbloqueio do aparelho e nunca vai para
// backup nem para outro aparelho.
const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

// 24 bytes em base64 viram exatamente 32 caracteres, o máximo que o MMKV aceita
// com AES-256.
const KEY_BYTES = 24;
export const KEY_LENGTH = 32;

export type EncryptionKey = {
  key: string;
  // true quando a chave acabou de ser gerada (primeiro uso ou chave perdida).
  created: boolean;
};

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

export function isValidKey(key: string | null): key is string {
  return key !== null && key.length === KEY_LENGTH;
}

// Lê a chave guardada. Se a leitura falhar (no Android, o Keystore pode ser
// invalidado), trata como chave perdida em vez de derrubar o app: o initStorage
// já sabe limpar os dados e recomeçar.
async function readStoredKey(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY_NAME, SECURE_STORE_OPTIONS);
  } catch {
    return null;
  }
}

// Lê a chave de criptografia do MMKV. Na primeira vez (ou se a guardada estiver
// corrompida ou ilegível), gera uma nova e guarda no SecureStore.
export async function getOrCreateEncryptionKey(): Promise<EncryptionKey> {
  const stored = await readStoredKey();
  if (isValidKey(stored)) {
    return { key: stored, created: false };
  }

  const key = toBase64(Crypto.getRandomBytes(KEY_BYTES));
  await SecureStore.setItemAsync(KEY_NAME, key, SECURE_STORE_OPTIONS);
  return { key, created: true };
}
