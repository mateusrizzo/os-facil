import { observable, syncState } from '@legendapp/state';
import { useValue } from '@legendapp/state/react';
import * as Crypto from 'expo-crypto';

import { pendingIdsFrom, selectOrders, type Filter } from './filters';
import type { ServiceOrder, ServiceOrderInput } from './schema';
import { getServiceOrders$ } from './store';
import { buildSummary, type Period, type Summary } from './summary';

// getPendingChanges não é observável e a pendência é registrada num setTimeout.
// Este contador avisa a tela para reler as pendências no tick seguinte.
const pendingVersion$ = observable(0);

function refreshPendingSoon() {
  setTimeout(() => pendingVersion$.set((v) => v + 1), 0);
}

export function create(input: ServiceOrderInput, now: Date = new Date()): string {
  const id = Crypto.randomUUID();
  const completedAt = input.status === 'done' ? now.toISOString() : null;
  getServiceOrders$()[id].set({ ...input, id, deleted: false, completed_at: completedAt });
  refreshPendingSoon();
  return id;
}

// set da OS inteira, e não assign: no Legend-State 3.0.0-beta.48, mudar vários
// campos de uma vez deixa todos menos um presos como pendência ("Não enviada").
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

export function remove(id: string): void {
  getServiceOrders$()[id].delete();
  refreshPendingSoon();
}

export function markAsPaid(id: string, paidAt: Date = new Date()): void {
  getServiceOrders$()[id].paid_at.set(paidAt.toISOString());
  refreshPendingSoon();
}

export function getById(id: string): ServiceOrder | undefined {
  return getServiceOrders$()[id].peek();
}

export function useServiceOrders({ filter, query }: { filter: Filter; query: string }) {
  return useValue(() => selectOrders(getServiceOrders$().get() ?? {}, filter, query));
}

export function useSummary(period: Period): Summary {
  return useValue(() =>
    buildSummary(Object.values(getServiceOrders$().get() ?? {}), period, new Date()),
  );
}

export function useServiceOrder(id: string): ServiceOrder | undefined {
  return useValue(() => getServiceOrders$()[id].get());
}

function readPendingIds(): Set<string> {
  return pendingIdsFrom(syncState(getServiceOrders$()).getPendingChanges());
}

export function usePendingIds(): Set<string> {
  return useValue(() => {
    const state$ = syncState(getServiceOrders$());
    pendingVersion$.get();
    state$.numPendingSets.get();
    state$.lastSync.get();
    return readPendingIds();
  });
}

export function getPendingCount(): number {
  return readPendingIds().size;
}

export function useSyncError(): Error | undefined {
  return useValue(() => syncState(getServiceOrders$()).error.get());
}

export function refresh(): Promise<void> {
  return syncState(getServiceOrders$()).sync();
}

export function useIsFirstLoad(): boolean {
  return useValue(() => !syncState(getServiceOrders$()).isLoaded.get());
}

export function useIsLocalLoaded(): boolean {
  return useValue(() => syncState(getServiceOrders$()).isPersistLoaded.get());
}
