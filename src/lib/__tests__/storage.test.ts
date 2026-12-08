// Testa a chave de criptografia e a abertura do MMKV, com SecureStore e MMKV
// simulados em memória. O estado simulado fica fora dos módulos para sobreviver
// ao jest.resetModules(), que simula o app sendo fechado e aberto de novo.

const mockSecureStore = new Map<string, string>();
const mockSetItemOptions: unknown[] = [];

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
  getItemAsync: jest.fn(async (name: string) => mockSecureStore.get(name) ?? null),
  setItemAsync: jest.fn(async (name: string, value: string, options: unknown) => {
    mockSecureStore.set(name, value);
    mockSetItemOptions.push(options);
  }),
}));

let mockRandomCalls = 0;

jest.mock('expo-crypto', () => ({
  getRandomBytes: jest.fn((count: number) => {
    mockRandomCalls += 1;
    return new Uint8Array(count).fill(mockRandomCalls);
  }),
}));

// Simula o arquivo do MMKV: os dados só são legíveis com a chave usada para gravar.
type MockFile = { encryptionKey?: string; data: Map<string, string> };
const mockFiles = new Map<string, MockFile>();

jest.mock('react-native-mmkv', () => ({
  createMMKV: ({ id, encryptionKey }: { id: string; encryptionKey?: string }) => {
    const file: MockFile = mockFiles.get(id) ?? { encryptionKey, data: new Map() };
    mockFiles.set(id, file);
    const canRead = () => file.encryptionKey === encryptionKey;
    const reset = () => {
      file.data = new Map();
      file.encryptionKey = encryptionKey;
    };
    return {
      getString: (key: string) => (canRead() ? file.data.get(key) : undefined),
      set: (key: string, value: unknown) => {
        if (!canRead()) reset();
        file.data.set(key, String(value));
      },
      clearAll: reset,
    };
  },
}));

const KEY_NAME = 'osfacil-mmkv-key';

// Carrega os módulos do zero, como numa nova abertura do app.
function openApp() {
  jest.resetModules();
  // require (e não import) para carregar uma cópia nova depois do reset.
  /* eslint-disable @typescript-eslint/no-require-imports */
  return {
    secureKey: require('../secureKey') as typeof import('../secureKey'),
    storage: require('../storage') as typeof import('../storage'),
  };
  /* eslint-enable @typescript-eslint/no-require-imports */
}

beforeEach(() => {
  mockSecureStore.clear();
  mockSetItemOptions.length = 0;
  mockFiles.clear();
  mockRandomCalls = 0;
});

describe('getOrCreateEncryptionKey', () => {
  it('gera uma chave de 32 caracteres na primeira vez e guarda só neste aparelho', async () => {
    const { secureKey } = openApp();

    const result = await secureKey.getOrCreateEncryptionKey();

    expect(result.created).toBe(true);
    expect(result.key).toHaveLength(32);
    expect(mockSecureStore.get(KEY_NAME)).toBe(result.key);
    expect(mockSetItemOptions).toEqual([
      { keychainAccessible: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY' },
    ]);
  });

  it('reutiliza a chave guardada nas próximas aberturas', async () => {
    const first = await openApp().secureKey.getOrCreateEncryptionKey();
    const second = await openApp().secureKey.getOrCreateEncryptionKey();

    expect(second).toEqual({ key: first.key, created: false });
    expect(mockRandomCalls).toBe(1);
  });

  it('gera uma nova se a guardada estiver corrompida', async () => {
    mockSecureStore.set(KEY_NAME, 'curta');

    const result = await openApp().secureKey.getOrCreateEncryptionKey();

    expect(result.created).toBe(true);
    expect(result.key).toHaveLength(32);
  });

  it('gera uma nova se a leitura do SecureStore falhar, sem derrubar o app', async () => {
    const { secureKey } = openApp();
    const SecureStore = jest.requireMock('expo-secure-store') as { getItemAsync: jest.Mock };
    SecureStore.getItemAsync.mockRejectedValueOnce(new Error('Keystore invalidado'));

    const result = await secureKey.getOrCreateEncryptionKey();

    expect(result.created).toBe(true);
    expect(mockSecureStore.get(KEY_NAME)).toBe(result.key);
  });
});

describe('initStorage', () => {
  it('no primeiro uso abre o MMKV sem marcar reset', async () => {
    const { storage } = openApp();

    await expect(storage.initStorage()).resolves.toEqual({ dataWasReset: false });
    expect(storage.getEncryptionKey()).toHaveLength(32);
  });

  it('mantém os dados quando a chave abre o MMKV', async () => {
    const first = openApp().storage;
    await first.initStorage();
    first.getStorage().set('ordem', 'OS 1');

    const second = openApp().storage;
    await expect(second.initStorage()).resolves.toEqual({ dataWasReset: false });
    expect(second.getStorage().getString('ordem')).toBe('OS 1');
  });

  it('limpa tudo e marca reset quando a chave guardada não abre os dados', async () => {
    const first = openApp().storage;
    await first.initStorage();
    first.getStorage().set('ordem', 'OS 1');

    // Outra chave válida no SecureStore, como depois de um reset do Keystore.
    mockSecureStore.set(KEY_NAME, 'B'.repeat(32));

    const second = openApp().storage;
    await expect(second.initStorage()).resolves.toEqual({ dataWasReset: true });
    expect(second.getStorage().getString('ordem')).toBeUndefined();
    // Grava a verificação de novo, então a próxima abertura já é normal.
    const third = openApp().storage;
    await expect(third.initStorage()).resolves.toEqual({ dataWasReset: false });
  });

  it('avisa se alguém tentar usar o armazenamento antes de iniciar', () => {
    const { storage } = openApp();

    expect(() => storage.getStorage()).toThrow('initStorage');
  });
});
