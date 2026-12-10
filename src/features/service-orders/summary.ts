import { isToReceive } from './filters';
import type { ServiceOrder } from './schema';

export type Period = 'week' | 'month';

type Range = { start: Date; end: Date };

export type Total = { cents: number; count: number };

export type SeriesItem = {
  label: string;
  fullLabel: string;
  cents: number;
  current: boolean;
};

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const WEEKDAYS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function shortLabel(text: string): string {
  return capitalize(text.slice(0, 3));
}

function startOfWeek(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday);
}

// Somar pelo construtor do Date, e não 24h em ms, aguenta o horário de verão.
function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function monthRange(year: number, month: number): Range {
  return { start: new Date(year, month, 1), end: new Date(year, month + 1, 1) };
}

export function periodRange(period: Period, now: Date): Range {
  if (period === 'week') {
    const start = startOfWeek(now);
    return { start, end: addDays(start, 7) };
  }
  return monthRange(now.getFullYear(), now.getMonth());
}

function previousRange(period: Period, now: Date): Range {
  const current = periodRange(period, now);
  if (period === 'week') {
    return { start: addDays(current.start, -7), end: current.start };
  }
  return monthRange(now.getFullYear(), now.getMonth() - 1);
}

function isInRange(iso: string | null | undefined, range: Range): boolean {
  if (!iso) return false;
  const time = new Date(iso).getTime();
  return time >= range.start.getTime() && time < range.end.getTime();
}

export function periodLabel(period: Period, now: Date): string {
  if (period === 'month') {
    return `${capitalize(MONTHS[now.getMonth()])} de ${now.getFullYear()}`;
  }
  const monday = startOfWeek(now);
  const sunday = addDays(monday, 6);
  const endText = `${sunday.getDate()} de ${MONTHS[sunday.getMonth()]}`;
  if (monday.getMonth() === sunday.getMonth()) {
    return `Semana de ${monday.getDate()} a ${endText}`;
  }
  return `Semana de ${monday.getDate()} de ${MONTHS[monday.getMonth()]} a ${endText}`;
}

export function previousPeriodName(period: Period, now: Date): string {
  if (period === 'week') return 'a semana passada';
  return MONTHS[previousRange(period, now).start.getMonth()];
}

function active(orders: ServiceOrder[]): ServiceOrder[] {
  return orders.filter((order) => !order.deleted);
}

function sumPaidIn(orders: ServiceOrder[], range: Range): Total {
  const paid = active(orders).filter((order) => isInRange(order.paid_at, range));
  const cents = paid.reduce((sum, order) => sum + order.total_cents, 0);
  return { cents, count: paid.length };
}

export function receivedInPeriod(orders: ServiceOrder[], period: Period, now: Date): Total {
  return sumPaidIn(orders, periodRange(period, now));
}

export function previousPeriodReceived(orders: ServiceOrder[], period: Period, now: Date): Total {
  return sumPaidIn(orders, previousRange(period, now));
}

export function percentChange(currentCents: number, previousCents: number): number | null {
  if (previousCents === 0) return null;
  return Math.round(((currentCents - previousCents) / previousCents) * 100);
}

export function toReceive(orders: ServiceOrder[]): Total {
  const pending = active(orders).filter(isToReceive);
  const cents = pending.reduce((sum, order) => sum + order.total_cents, 0);
  return { cents, count: pending.length };
}

export function completedInPeriod(orders: ServiceOrder[], period: Period, now: Date): number {
  const range = periodRange(period, now);
  return active(orders).filter((order) => isInRange(order.completed_at, range)).length;
}

export function scheduledAhead(orders: ServiceOrder[], period: Period, now: Date): number {
  const range = { start: now, end: periodRange(period, now).end };
  return active(orders).filter(
    (order) => order.status === 'scheduled' && isInRange(order.scheduled_at, range),
  ).length;
}

export function earningsSeries(orders: ServiceOrder[], period: Period, now: Date): SeriesItem[] {
  if (period === 'month') {
    const items: SeriesItem[] = [];
    for (let back = 5; back >= 0; back--) {
      const range = monthRange(now.getFullYear(), now.getMonth() - back);
      const name = MONTHS[range.start.getMonth()];
      items.push({
        label: shortLabel(name),
        fullLabel: name,
        cents: sumPaidIn(orders, range).cents,
        current: back === 0,
      });
    }
    return items;
  }

  const monday = startOfWeek(now);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return WEEKDAYS.map((name, index) => {
    const start = addDays(monday, index);
    return {
      label: shortLabel(name),
      fullLabel: name,
      cents: sumPaidIn(orders, { start, end: addDays(start, 1) }).cents,
      current: start.getTime() === today,
    };
  });
}

export type Summary = {
  hasOrders: boolean;
  periodLabel: string;
  previousPeriodName: string;
  received: Total;
  changePercent: number | null;
  toReceive: Total;
  completed: number;
  scheduledAhead: number;
  series: SeriesItem[];
};

export function buildSummary(orders: ServiceOrder[], period: Period, now: Date): Summary {
  const received = receivedInPeriod(orders, period, now);
  const previous = previousPeriodReceived(orders, period, now);
  return {
    hasOrders: active(orders).length > 0,
    periodLabel: periodLabel(period, now),
    previousPeriodName: previousPeriodName(period, now),
    received,
    changePercent: percentChange(received.cents, previous.cents),
    toReceive: toReceive(orders),
    completed: completedInPeriod(orders, period, now),
    scheduledAhead: scheduledAhead(orders, period, now),
    series: earningsSeries(orders, period, now),
  };
}
