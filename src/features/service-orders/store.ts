import { observable, syncState, type Observable } from '@legendapp/state';
import { observablePersistMMKV } from '@legendapp/state/persist-plugins/mmkv';
import { syncedSupabase } from '@legendapp/state/sync-plugins/supabase';
import * as Crypto from 'expo-crypto';

import { getEncryptionKey, STORAGE_ID } from '../../lib/storage';
import { supabase } from '../../lib/supabase';
import type { ServiceOrder } from './schema';

export type ServiceOrdersStore = Observable<Record<string, ServiceOrder>>;

// As OS ficam num objeto { [id]: OS }. A tela lê e escreve só aqui; o
// syncedSupabase envia as mudanças para o Supabase e traz as novas por baixo.
function createStore(): ServiceOrdersStore {
  const store$ = observable(
    syncedSupabase({
      supabase,
      collection: 'service_orders',
      actions: ['read', 'create', 'update', 'delete'],
      realtime: false,
      // Depois do primeiro sync, busca só o que mudou desde o último (updated_at).
      changesSince: 'last-sync',
      fieldCreatedAt: 'created_at',
      fieldUpdatedAt: 'updated_at',
      // Com fieldDeleted, excluir vira um update com deleted = true (soft delete).
      fieldDeleted: 'deleted',
      generateId: () => Crypto.randomUUID(),
      persist: {
        name: 'service_orders',
        // Mesmo arquivo MMKV cifrado do resto do app.
        plugin: observablePersistMMKV({
          id: STORAGE_ID,
          encryptionKey: getEncryptionKey(),
          encryptionType: 'AES-256',
        }),
        // Guarda as alterações não enviadas e tenta de novo quando o app reabre.
        retrySync: true,
      },
      // Sem internet, continua tentando, com espera crescente até 30 segundos.
      retry: { infinite: true, backoff: 'exponential', maxDelay: 30_000 },
    }),
  );
  // O tipo gerado do banco tem status como string e datas obrigatórias. O tipo
  // local (ServiceOrder) é mais preciso: status do enum e datas opcionais até o
  // primeiro sync. Os dois tipos não se encaixam direto, por isso o cast passa
  // por unknown. O preço: o TypeScript para de comparar o banco com o tipo
  // local. Quem garante que eles batem é o schema zod, igual às constraints.
  return store$ as unknown as ServiceOrdersStore;
}

// Criada só na primeira leitura, depois do login, porque precisa da chave do
// MMKV e de uma sessão para o RLS devolver as OS do usuário.
let store$: ServiceOrdersStore | null = null;

export function getServiceOrders$(): ServiceOrdersStore {
  if (store$ === null) {
    store$ = createStore();
  }
  return store$;
}

// No logout: apaga as OS salvas no aparelho e descarta a store, para a próxima
// conta começar do zero.
export async function resetServiceOrdersStore(): Promise<void> {
  if (store$ !== null) {
    await syncState(store$).clearPersist();
    store$ = null;
  }
}
