// Único ponto de acesso às OS para as telas. Esconde o Legend-State e o sync.
import { observable, syncState } from '@legendapp/state';
import { useValue } from '@legendapp/state/react';
import * as Crypto from 'expo-crypto';

import { pendingIdsFrom, selectOrders, type Filter } from './filters';
import type { ServiceOrder, ServiceOrderInput } from './schema';
import { getServiceOrders$ } from './store';
import { buildSummary, type Period, type Summary } from './summary';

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
// Se já nasce concluída, a conclusão é agora.
export function create(input: ServiceOrderInput, now: Date = new Date()): string {
  const id = Crypto.randomUUID();
  const completedAt = input.status === 'done' ? now.toISOString() : null;
  getServiceOrders$()[id].set({ ...input, id, deleted: false, completed_at: completedAt });
  refreshPendingSoon();
  return id;
}

// Regra do completed_at na edição:
// - passou a ser Concluída: a conclusão é agora;
// - saiu de Concluída: limpa;
// - continuou Concluída: mantém a data original.
//
// A OS é gravada inteira, num set só, e não com assign. Motivo: no
// Legend-State 3.0.0-beta.48, quando uma escrita muda dois ou mais campos da
// mesma OS, o envio funciona, mas só um dos campos sai da lista de pendências.
// Os outros ficam como "Não enviada" para sempre. Com um set só, a edição vira
// uma única mudança, que é liberada inteira quando o servidor confirma.
export function update(id: string, input: ServiceOrderInput, now: Date = new Date()): void {
  const current = getById(id);
  if (!current) return;

  const wasDone = current.status === 'done';
  const isDone = input.status === 'done';

  let completedAt = current.completed_at;
  if (isDone && !wasDone) completedAt = now.toISOString();
  if (!isDone && wasDone) completedAt = null;

  getServiceOrders$()[id].set({ ...current, ...input, completed_at: completedAt });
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

// Números da tela de Resumo, calculados das OS do aparelho (funciona offline).
// Recalcula quando qualquer OS muda. O "agora" é lido a cada cálculo.
export function useSummary(period: Period): Summary {
  return useValue(() =>
    buildSummary(Object.values(getServiceOrders$().get() ?? {}), period, new Date()),
  );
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
