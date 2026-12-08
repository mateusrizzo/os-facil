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

// "A receber" = concluída e ainda sem data de pagamento.
export function isToReceive(order: ServiceOrder): boolean {
  return order.status === 'done' && order.paid_at === null;
}

export function matchesFilter(order: ServiceOrder, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'toReceive') return isToReceive(order);
  return order.status === filter;
}

// Busca por nome, endereço ou telefone, sem diferenciar acentos e maiúsculas.
// O telefone é comparado só pelos dígitos, então "(11) 9123" e "119123" acham o mesmo.
export function matchesQuery(order: ServiceOrder, query: string): boolean {
  const text = normalizeText(query);
  if (text === '') return true;

  if (normalizeText(order.client_name).includes(text)) return true;
  if (normalizeText(order.address).includes(text)) return true;

  const digits = normalizePhone(query);
  return digits.length > 0 && order.client_phone !== null && order.client_phone.includes(digits);
}

// Mais recentes primeiro. A OS que ainda não foi enviada não tem created_at
// e é a mais nova de todas, então vai para o topo.
function compareNewestFirst(a: ServiceOrder, b: ServiceOrder): number {
  if (!a.created_at) return -1;
  if (!b.created_at) return 1;
  return b.created_at.localeCompare(a.created_at);
}

// Lista pronta para a tela: sem excluídas, filtrada, buscada e ordenada.
export function selectOrders(
  orders: Record<string, ServiceOrder>,
  filter: Filter,
  query: string,
): ServiceOrder[] {
  return Object.values(orders)
    .filter((order) => !order.deleted && matchesFilter(order, filter) && matchesQuery(order, query))
    .sort(compareNewestFirst);
}

// As chaves de getPendingChanges são caminhos como "id" ou "id/status".
// O primeiro pedaço é sempre o id da OS.
export function pendingIdsFrom(pendingChanges: Record<string, unknown> | undefined): Set<string> {
  return new Set(Object.keys(pendingChanges ?? {}).map((path) => path.split('/')[0]));
}
