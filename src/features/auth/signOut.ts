import { Alert } from 'react-native';

import { clearLocalData } from '../../lib/storage';
import { supabase } from '../../lib/supabase';
import { getPendingCount } from '../service-orders/serviceOrders';
import { resetServiceOrdersStore } from '../service-orders/store';

// Sai da conta e apaga os dados locais.
// scope 'local' remove a sessão do aparelho sem chamar o servidor, então
// funciona offline.
export async function signOut(): Promise<void> {
  await resetServiceOrdersStore();
  await supabase.auth.signOut({ scope: 'local' });
  clearLocalData();
}

// Pergunta antes de sair se houver OS ainda não enviadas, porque o logout apaga
// o que está só no aparelho. Devolve true se o usuário confirmou.
export function confirmSignOut(): Promise<boolean> {
  const pending = getPendingCount();
  if (pending === 0) {
    return Promise.resolve(true);
  }

  const message =
    pending === 1
      ? '1 alteração ainda não foi enviada e será perdida se você sair agora.'
      : `${pending} alterações ainda não foram enviadas e serão perdidas se você sair agora.`;

  return new Promise((resolve) => {
    Alert.alert('Sair sem enviar?', `${message} Conecte-se à internet e espere o envio para não perder nada.`, [
      { text: 'Ficar', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Sair mesmo assim', style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
}
