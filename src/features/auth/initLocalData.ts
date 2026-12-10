import { initStorage } from '../../lib/storage';
import { supabase } from '../../lib/supabase';

// Se os dados locais foram apagados, descarta a sessão também e volta ao login.
export async function initLocalData(): Promise<void> {
  const { dataWasReset } = await initStorage();
  if (dataWasReset) {
    await supabase.auth.signOut({ scope: 'local' });
  }
}
