// Cálculos da tela de Resumo. Funções puras: recebem a lista de OS e o "agora",
// para os testes controlarem a data. Tudo sai das OS que já estão no aparelho.
//
// Períodos no fuso do aparelho: a semana vai de segunda 00:00 até domingo
// 23:59:59, e o mês é o mês do calendário. Cada período é um intervalo
// [início, fim), com o fim sendo o primeiro instante do período seguinte.
import { isToReceive } from './filters';
import type { ServiceOrder } from './schema';

export type Period = 'week' | 'month';

type Range = { start: Date; end: Date };

// Soma em centavos e quantidade de OS que entraram na soma.
export type Total = { cents: number; count: number };

export type SeriesItem = {
  label: string; // "Jul" ou "Seg", embaixo da barra
  fullLabel: string; // "julho" ou "segunda", para o leitor de tela
  cents: number;
  current: boolean; // período atual, destacado no gráfico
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

// Na ordem da semana do app, começando na segunda.
const WEEKDAYS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "julho" vira "Jul"; "terça" vira "Ter".
function shortLabel(text: string): string {
  return capitalize(text.slice(0, 3));
}

// ---------- Períodos ----------

// Segunda-feira 00:00 da semana de "date". getDay() devolve 0 no domingo,
// então o domingo fica 6 dias depois da segunda.
function startOfWeek(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday);
}

// O construtor de Date ajusta sozinho dia 32, mês 13 e afins, e sempre
// devolve 00:00 local. Por isso somar dias assim funciona até na troca de
// horário de verão, ao contrário de somar 24 horas em milissegundos.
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

// O período anterior inteiro: a semana passada ou o mês passado.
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

// "Dezembro de 2026" ou "Semana de 7 a 13 de dezembro".
// Se a semana cruza dois meses: "Semana de 30 de novembro a 6 de dezembro".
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

// Como a tela chama o período anterior na comparação: "+13% que novembro".
export function previousPeriodName(period: Period, now: Date): string {
  if (period === 'week') return 'a semana passada';
  return MONTHS[previousRange(period, now).start.getMonth()];
}

// ---------- Cálculos ----------

function active(orders: ServiceOrder[]): ServiceOrder[] {
  return orders.filter((order) => !order.deleted);
}

function sumPaidIn(orders: ServiceOrder[], range: Range): Total {
  const paid = active(orders).filter((order) => isInRange(order.paid_at, range));
  const cents = paid.reduce((sum, order) => sum + order.total_cents, 0);
  return { cents, count: paid.length };
}

// Quanto entrou no período: OS com pagamento marcado dentro dele.
export function receivedInPeriod(orders: ServiceOrder[], period: Period, now: Date): Total {
  return sumPaidIn(orders, periodRange(period, now));
}

// O mesmo cálculo para o período anterior inteiro, para a comparação.
export function previousPeriodReceived(orders: ServiceOrder[], period: Period, now: Date): Total {
  return sumPaidIn(orders, previousRange(period, now));
}

// Variação em % arredondada, ou null quando o anterior é zero (não dá para
// comparar com nada, então a tela não mostra a comparação).
export function percentChange(currentCents: number, previousCents: number): number | null {
  if (previousCents === 0) return null;
  return Math.round(((currentCents - previousCents) / previousCents) * 100);
}

// Concluídas e ainda não pagas, de qualquer época: não depende do período.
// Mesma regra do filtro "A receber" da lista.
export function toReceive(orders: ServiceOrder[]): Total {
  const pending = active(orders).filter(isToReceive);
  const cents = pending.reduce((sum, order) => sum + order.total_cents, 0);
  return { cents, count: pending.length };
}

export function completedInPeriod(orders: ServiceOrder[], period: Period, now: Date): number {
  const range = periodRange(period, now);
  return active(orders).filter((order) => isInRange(order.completed_at, range)).length;
}

// Agendadas daqui até o fim do período (as que já passaram da hora não contam).
export function scheduledAhead(orders: ServiceOrder[], period: Period, now: Date): number {
  const range = { start: now, end: periodRange(period, now).end };
  return active(orders).filter(
    (order) => order.status === 'scheduled' && isInRange(order.scheduled_at, range),
  ).length;
}

// Barras do gráfico.
// Mês: o recebido em cada um dos últimos 6 meses, terminando no atual.
// Semana: o recebido em cada dia, de segunda a domingo.
export function earningsSeries(orders: ServiceOrder[], period: Period, now: Date): SeriesItem[] {
  if (period === 'month') {
    const items: SeriesItem[] = [];
    for (let back = 5; back >= 0; back--) {
      // new Date(2026, -1, 1) é dezembro de 2025: o construtor volta o ano sozinho.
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

// ---------- Tudo junto, para a tela ----------

export type Summary = {
  hasOrders: boolean;
  periodLabel: string;
  previousPeriodName: string;
  received: Total;
  changePercent: number | null; // null: não mostra a comparação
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
