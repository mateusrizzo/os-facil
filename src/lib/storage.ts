import { createMMKV, type MMKV } from 'react-native-mmkv';

import { getOrCreateEncryptionKey } from './secureKey';

// Mesmo id que o plugin de persistência do Legend-State vai usar (etapa 3).
export const STORAGE_ID = 'osfacil-data';

// Valor fixo gravado no primeiro uso. Se ao abrir ele não estiver lá, a chave
// atual não abre os dados (ou os dados sumiram).
const CHECK_KEY = 'key-check';
const CHECK_VALUE = 'ok';

type StorageState = { storage: MMKV; encryptionKey: string };

let state: StorageState | null = null;

// Resolve quando initStorage() termina. Quem é criado antes disso (como o
// cliente do Supabase, que lê a sessão logo ao ser criado) espera por aqui.
let markReady: () => void = () => {};
export const storageReady = new Promise<void>((resolve) => {
  markReady = resolve;
});

export type StorageInit = {
  // true quando havia uma chave mas ela não abriu os dados. Os dados locais
  // foram apagados e a sessão precisa ser descartada (feito na etapa de auth).
  dataWasReset: boolean;
};

// Precisa terminar antes de qualquer leitura ou escrita local. O layout raiz
// segura a splash até aqui.
export async function initStorage(): Promise<StorageInit> {
  const { key, created } = await getOrCreateEncryptionKey();
  const storage = createMMKV({ id: STORAGE_ID, encryptionKey: key, encryptionType: 'AES-256' });

  let dataWasReset = false;
  if (storage.getString(CHECK_KEY) !== CHECK_VALUE) {
    // Chave nova = primeiro uso, nada a descartar. Chave antiga que não abre os
    // dados = troca de aparelho, reset do Keystore ou reinstalação no iOS.
    // Em qualquer caso, começa do zero: as OS voltam do servidor no próximo sync.
    storage.clearAll();
    storage.set(CHECK_KEY, CHECK_VALUE);
    dataWasReset = !created;
  }

  state = { storage, encryptionKey: key };
  markReady();
  return { dataWasReset };
}

// Apaga os dados locais no logout. Grava a verificação de novo para a próxima
// abertura não confundir "sem dados" com "chave que não abre".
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
