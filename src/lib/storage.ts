import { createMMKV, type MMKV } from 'react-native-mmkv';

import { getOrCreateEncryptionKey } from './secureKey';

export const STORAGE_ID = 'osfacil-data';

const CHECK_KEY = 'key-check';
const CHECK_VALUE = 'ok';

type StorageState = { storage: MMKV; encryptionKey: string };

let state: StorageState | null = null;

let markReady: () => void = () => {};
export const storageReady = new Promise<void>((resolve) => {
  markReady = resolve;
});

export type StorageInit = {
  dataWasReset: boolean;
};

export async function initStorage(): Promise<StorageInit> {
  const { key, created } = await getOrCreateEncryptionKey();
  const storage = createMMKV({ id: STORAGE_ID, encryptionKey: key, encryptionType: 'AES-256' });

  let dataWasReset = false;
  if (storage.getString(CHECK_KEY) !== CHECK_VALUE) {
    // Chave que não abre os dados: troca de aparelho, reset do Keystore ou
    // reinstalação no iOS. Começa do zero e as OS voltam no próximo sync.
    storage.clearAll();
    storage.set(CHECK_KEY, CHECK_VALUE);
    dataWasReset = !created;
  }

  state = { storage, encryptionKey: key };
  markReady();
  return { dataWasReset };
}

export function clearLocalData(): void {
  const { storage } = getState();
  storage.clearAll();
  storage.set(CHECK_KEY, CHECK_VALUE);
}

function getState(): StorageState {
  if (state === null) {
    throw new Error('Armazenamento local ainda não foi iniciado. Chame initStorage() antes.');
  }
  return state;
}

export function getStorage(): MMKV {
  return getState().storage;
}

export function getEncryptionKey(): string {
  return getState().encryptionKey;
}
