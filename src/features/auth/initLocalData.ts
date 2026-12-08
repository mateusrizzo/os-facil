import { initStorage } from '../../lib/storage';
import { supabase } from '../../lib/supabase';

// Abre o armazenamento local antes de qualquer tela. Se a chave guardada não
// abriu os dados (troca de aparelho, reset do Keystore, reinstalação no iOS),
// os dados locais já foram apagados: descarta a sessão também, para o app
// voltar ao login. As OS voltam do servidor no próximo sync.
export async function initLocalData(): Promise<void> {
  const { dataWasReset } = await initStorage();
  if (dataWasReset) {
    await supabase.auth.signOut({ scope: 'local' });
  }
}
