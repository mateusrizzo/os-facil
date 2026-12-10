import { observable, syncState, type Observable } from '@legendapp/state';
import { observablePersistMMKV } from '@legendapp/state/persist-plugins/mmkv';
import { syncedSupabase } from '@legendapp/state/sync-plugins/supabase';
import * as Crypto from 'expo-crypto';

import { getEncryptionKey, STORAGE_ID } from '../../lib/storage';
import { supabase } from '../../lib/supabase';
import type { ServiceOrder } from './schema';

export type ServiceOrdersStore = Observable<Record<string, ServiceOrder>>;

function createStore(): ServiceOrdersStore {
  const store$ = observable(
    syncedSupabase({
      supabase,
      collection: 'service_orders',
      actions: ['read', 'create', 'update', 'delete'],
      realtime: false,
      changesSince: 'last-sync',
      fieldCreatedAt: 'created_at',
      fieldUpdatedAt: 'updated_at',
      // Com fieldDeleted, excluir vira um update com deleted = true (soft delete).
      fieldDeleted: 'deleted',
      generateId: () => Crypto.randomUUID(),
      persist: {
        name: 'service_orders',
        plugin: observablePersistMMKV({
          id: STORAGE_ID,
          encryptionKey: getEncryptionKey(),
          encryptionType: 'AES-256',
        }),
        retrySync: true,
      },
      retry: { infinite: true, backoff: 'exponential', maxDelay: 30_000 },
    }),
  );
  // O tipo do banco e o tipo local não se encaixam direto (status, datas
  // opcionais). Quem garante que batem é o schema zod, igual às constraints.
  return store$ as unknown as ServiceOrdersStore;
}

// Criada só depois do login: precisa da chave do MMKV e de uma sessão para o RLS.
let store$: ServiceOrdersStore | null = null;

export function getServiceOrders$(): ServiceOrdersStore {
  if (store$ === null) {
    store$ = createStore();
  }
  return store$;
}

export async function resetServiceOrdersStore(): Promise<void> {
  if (store$ !== null) {
    await syncState(store$).clearPersist();
    store$ = null;
  }
}
