import { clearLocalData } from '../../lib/storage';
import { supabase } from '../../lib/supabase';

// Sai da conta e apaga os dados locais.
// scope 'local' remove a sessão do aparelho sem chamar o servidor, então
// funciona offline. O aviso de alterações pendentes e o clearPersist do
// Legend-State entram na etapa 3, junto com a store das OS.
export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
  clearLocalData();
}
