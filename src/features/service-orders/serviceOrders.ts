// Único ponto de acesso às OS para as telas. Esconde o Legend-State e o sync.
import { observable, syncState } from '@legendapp/state';
import { useValue } from '@legendapp/state/react';
import * as Crypto from 'expo-crypto';

import { pendingIdsFrom, selectOrders, type Filter } from './filters';
import type { ServiceOrder, ServiceOrderInput } from './schema';
import { getServiceOrders$ } from './store';

// getPendingChanges não é observável, e o Legend-State registra a pendência num
// setTimeout logo depois da escrita. Offline, nada observável muda depois disso.
// Este contador avisa a tela para ler as pendências de novo, no tick seguinte.
const pendingVersion$ = observable(0);

function refreshPendingSoon() {
  setTimeout(() => pendingVersion$.set((v) => v + 1), 0);
}

// ---------- Escrita ----------
// Tudo é gravado no estado local na hora. O envio ao Supabase acontece por baixo.

// Cria a OS e devolve o id (gerado no app, então funciona offline).
export function create(input: ServiceOrderInput): string {
  const id = Crypto.randomUUID();
  getServiceOrders$()[id].set({ ...input, id, deleted: false });
  refreshPendingSoon();
  return id;
}

export function update(id: string, input: ServiceOrderInput): void {
  getServiceOrders$()[id].assign(input);
  refreshPendingSoon();
}

// Soft delete: some da lista e vai para o servidor como deleted = true.
export function remove(id: string): void {
  getServiceOrders$()[id].delete();
  refreshPendingSoon();
}

export function markAsPaid(id: string, paidAt: Date = new Date()): void {
  getServiceOrders$()[id].paid_at.set(paidAt.toISOString());
  refreshPendingSoon();
}

// ---------- Leitura ----------

export function getById(id: string): ServiceOrder | undefined {
  return getServiceOrders$()[id].peek();
}

// Lista para a tela, já filtrada, buscada e ordenada. Atualiza sozinha.
export function useServiceOrders({ filter, query }: { filter: Filter; query: string }) {
  return useValue(() => selectOrders(getServiceOrders$().get() ?? {}, filter, query));
}

export function useServiceOrder(id: string): ServiceOrder | undefined {
  return useValue(() => getServiceOrders$()[id].get());
}

// Ids das OS com alterações ainda não enviadas ao servidor.
function readPendingIds(): Set<string> {
  return pendingIdsFrom(syncState(getServiceOrders$()).getPendingChanges());
}

// Recalcula depois de cada escrita (pendingVersion$) e quando um envio começa
// ou termina (numPendingSets) ou chegam dados do servidor (lastSync).
export function usePendingIds(): Set<string> {
  return useValue(() => {
    const state$ = syncState(getServiceOrders$());
    pendingVersion$.get();
    state$.numPendingSets.get();
    state$.lastSync.get();
    return readPendingIds();
  });
}

// Para o aviso de logout, fora de componentes.
export function getPendingCount(): number {
  return readPendingIds().size;
}

// Erro da última tentativa de buscar ou enviar (sem internet, servidor fora).
export function useSyncError(): Error | undefined {
  return useValue(() => syncState(getServiceOrders$()).error.get());
}

// Busca o que mudou no servidor. Usado no "puxar para atualizar" e no "Tentar de novo".
export function refresh(): Promise<void> {
  return syncState(getServiceOrders$()).sync();
}

// Primeiro carregamento: true até as OS salvas no aparelho e a primeira resposta
// do servidor chegarem. Usado pelo estado de "carregando" da lista.
export function useIsFirstLoad(): boolean {
  return useValue(() => !syncState(getServiceOrders$()).isLoaded.get());
}

// true quando as OS salvas no aparelho já foram lidas, mesmo sem resposta do
// servidor. Offline, é o máximo que dá para esperar.
export function useIsLocalLoaded(): boolean {
  return useValue(() => syncState(getServiceOrders$()).isPersistLoaded.get());
}
