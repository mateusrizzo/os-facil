// "Chave que não abre os dados força o login": a parte do MMKV está em
// lib/__tests__/storage.test.ts; aqui fica a ligação com a sessão.
import { initLocalData } from '../initLocalData';

const mockInitStorage = jest.fn();
const mockSignOut = jest.fn();

jest.mock('../../../lib/storage', () => ({
  initStorage: () => mockInitStorage(),
}));

jest.mock('../../../lib/supabase', () => ({
  supabase: { auth: { signOut: (options: unknown) => mockSignOut(options) } },
}));

beforeEach(() => {
  mockInitStorage.mockReset();
  mockSignOut.mockReset().mockResolvedValue({ error: null });
});

describe('initLocalData', () => {
  it('descarta a sessão (sem chamar o servidor) quando os dados locais foram apagados', async () => {
    mockInitStorage.mockResolvedValue({ dataWasReset: true });

    await initLocalData();

    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('mantém a sessão quando a chave abriu os dados', async () => {
    mockInitStorage.mockResolvedValue({ dataWasReset: false });

    await initLocalData();

    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('repassa o erro se o armazenamento não abrir', async () => {
    mockInitStorage.mockRejectedValue(new Error('SecureStore indisponível'));

    await expect(initLocalData()).rejects.toThrow('SecureStore indisponível');
    expect(mockSignOut).not.toHaveBeenCalled();
  });
});
