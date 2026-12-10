import { normalizePhone } from '../../lib/phone';
import { normalizeText } from '../../lib/text';
import type { ServiceOrder } from './schema';

export type Filter = 'all' | 'quote' | 'scheduled' | 'done' | 'toReceive' | 'canceled';

export const FILTER_LABELS: Record<Filter, string> = {
  all: 'Todas',
  quote: 'Orçamento',
  scheduled: 'Agendadas',
  done: 'Concluídas',
  toReceive: 'A receber',
  canceled: 'Canceladas',
};

export function isToReceive(order: ServiceOrder): boolean {
  return order.status === 'done' && order.paid_at === null;
}

export function matchesFilter(order: ServiceOrder, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'toReceive') return isToReceive(order);
  return order.status === filter;
}

export function matchesQuery(order: ServiceOrder, query: string): boolean {
  const text = normalizeText(query);
  if (text === '') return true;

  if (normalizeText(order.client_name).includes(text)) return true;
  if (normalizeText(order.address).includes(text)) return true;

  const digits = normalizePhone(query);
  return digits.length > 0 && order.client_phone !== null && order.client_phone.includes(digits);
}

// OS ainda não enviada não tem created_at: é a mais nova, vai para o topo.
function compareNewestFirst(a: ServiceOrder, b: ServiceOrder): number {
  if (!a.created_at) return -1;
  if (!b.created_at) return 1;
  return b.created_at.localeCompare(a.created_at);
}

export function selectOrders(
  orders: Record<string, ServiceOrder>,
  filter: Filter,
  query: string,
): ServiceOrder[] {
  return Object.values(orders)
    .filter((order) => !order.deleted && matchesFilter(order, filter) && matchesQuery(order, query))
    .sort(compareNewestFirst);
}

// Chaves de getPendingChanges: "id" ou "id/status".
export function pendingIdsFrom(pendingChanges: Record<string, unknown> | undefined): Set<string> {
  return new Set(Object.keys(pendingChanges ?? {}).map((path) => path.split('/')[0]));
}
