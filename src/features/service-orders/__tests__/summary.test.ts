// As datas são criadas com new Date(ano, mês, dia, ...), que usa o fuso do
// aparelho, igual às funções do resumo. Assim os testes passam em qualquer fuso.
// Lembrete: no Date, o mês começa em 0 (11 é dezembro).
import type { ServiceOrder } from '../schema';
import {
  buildSummary,
  completedInPeriod,
  earningsSeries,
  percentChange,
  periodLabel,
  previousPeriodName,
  previousPeriodReceived,
  receivedInPeriod,
  scheduledAhead,
  toReceive,
} from '../summary';

let nextId = 0;

function order(fields: Partial<ServiceOrder>): ServiceOrder {
  return {
    id: `os-${++nextId}`,
    deleted: false,
    client_name: 'Cliente',
    client_phone: null,
    address: 'Rua A, 1',
    description: '',
    status: 'done',
    scheduled_at: null,
    paid_at: null,
    completed_at: null,
    total_cents: 10000,
    ...fields,
  };
}

// Atalho para datas locais em ISO, como ficam no estado.
function at(year: number, month: number, day: number, hour = 12, minute = 0): string {
  return new Date(year, month, day, hour, minute).toISOString();
}

// Quarta, 9 de dezembro de 2026. A semana vai de 7 (segunda) a 13 (domingo).
const now = new Date(2026, 11, 9, 10, 0);

describe('receivedInPeriod', () => {
  it('na semana, conta do domingo 23:59 e corta na segunda 00:00 seguinte', () => {
    const orders = [
      order({ paid_at: at(2026, 11, 6, 23, 59), total_cents: 1 }), // domingo da semana passada
      order({ paid_at: at(2026, 11, 7, 0, 0), total_cents: 100 }), // segunda 00:00: entra
      order({ paid_at: at(2026, 11, 13, 23, 59), total_cents: 200 }), // domingo 23:59: entra
      order({ paid_at: at(2026, 11, 14, 0, 0), total_cents: 1000 }), // segunda seguinte: fora
    ];

    expect(receivedInPeriod(orders, 'week', now)).toEqual({ cents: 300, count: 2 });
  });

  it('no mês, inclui o último dia e corta no dia 1 do mês seguinte', () => {
    const orders = [
      order({ paid_at: at(2026, 10, 30, 23, 59), total_cents: 1 }), // 30 de novembro
      order({ paid_at: at(2026, 11, 1, 0, 0), total_cents: 100 }),
      order({ paid_at: at(2026, 11, 31, 23, 59), total_cents: 200 }), // 31 de dezembro
      order({ paid_at: at(2027, 0, 1, 0, 0), total_cents: 1000 }),
    ];

    expect(receivedInPeriod(orders, 'month', now)).toEqual({ cents: 300, count: 2 });
  });

  it('não conta OS sem pagamento nem OS excluída', () => {
    const orders = [
      order({ paid_at: at(2026, 11, 8), total_cents: 100 }),
      order({ paid_at: null, total_cents: 200 }),
      order({ paid_at: at(2026, 11, 8), total_cents: 400, deleted: true }),
    ];

    expect(receivedInPeriod(orders, 'month', now)).toEqual({ cents: 100, count: 1 });
  });
});

describe('previousPeriodReceived', () => {
  it('soma a semana anterior inteira', () => {
    const orders = [
      order({ paid_at: at(2026, 10, 30, 0, 0), total_cents: 100 }), // segunda passada
      order({ paid_at: at(2026, 11, 6, 23, 59), total_cents: 200 }), // domingo passado
      order({ paid_at: at(2026, 11, 7, 0, 0), total_cents: 1000 }), // já é esta semana
    ];

    expect(previousPeriodReceived(orders, 'week', now)).toEqual({ cents: 300, count: 2 });
  });

  it('soma o mês anterior inteiro, inclusive na virada do ano', () => {
    const january = new Date(2027, 0, 15);
    const orders = [
      order({ paid_at: at(2026, 11, 1, 0, 0), total_cents: 100 }),
      order({ paid_at: at(2026, 11, 31, 23, 59), total_cents: 200 }),
      order({ paid_at: at(2027, 0, 2), total_cents: 1000 }),
    ];

    expect(previousPeriodReceived(orders, 'month', january)).toEqual({ cents: 300, count: 2 });
  });
});

describe('percentChange', () => {
  it('calcula a variação arredondada', () => {
    expect(percentChange(15000, 10000)).toBe(50);
    expect(percentChange(5000, 15000)).toBe(-67);
  });

  it('não compara quando o período anterior está zerado', () => {
    expect(percentChange(15000, 0)).toBeNull();
    expect(percentChange(0, 0)).toBeNull();
  });
});

describe('toReceive', () => {
  it('soma as concluídas sem pagamento de qualquer época e ignora o resto', () => {
    const orders = [
      order({ completed_at: at(2025, 0, 10), total_cents: 100 }), // concluída há quase 2 anos
      order({ completed_at: at(2026, 11, 8), total_cents: 200 }),
      order({ paid_at: at(2026, 11, 8), total_cents: 1000 }), // já paga
      order({ status: 'scheduled', total_cents: 1000 }),
      order({ total_cents: 1000, deleted: true }),
    ];

    expect(toReceive(orders)).toEqual({ cents: 300, count: 2 });
  });
});

describe('completedInPeriod', () => {
  it('conta pelo completed_at dentro do período, sem excluídas', () => {
    const orders = [
      order({ completed_at: at(2026, 11, 7, 0, 0) }),
      order({ completed_at: at(2026, 11, 13, 23, 59) }),
      order({ completed_at: at(2026, 11, 6, 23, 59) }), // semana passada
      order({ completed_at: at(2026, 11, 8), deleted: true }),
      order({ completed_at: null }),
    ];

    expect(completedInPeriod(orders, 'week', now)).toBe(2);
    expect(completedInPeriod(orders, 'month', now)).toBe(3);
  });
});

describe('scheduledAhead', () => {
  it('conta as agendadas de agora até o fim do período', () => {
    const orders = [
      order({ status: 'scheduled', scheduled_at: at(2026, 11, 9, 9, 0) }), // já passou hoje
      order({ status: 'scheduled', scheduled_at: at(2026, 11, 9, 14, 0) }),
      order({ status: 'scheduled', scheduled_at: at(2026, 11, 13, 23, 59) }),
      order({ status: 'scheduled', scheduled_at: at(2026, 11, 20) }), // próxima semana
      order({ status: 'quote', scheduled_at: at(2026, 11, 10) }), // não é agendada
      order({ status: 'scheduled', scheduled_at: at(2026, 11, 10), deleted: true }),
    ];

    expect(scheduledAhead(orders, 'week', now)).toBe(2);
    expect(scheduledAhead(orders, 'month', now)).toBe(3);
  });
});

describe('earningsSeries', () => {
  it('no mês, mostra os últimos 6 meses com zero nos meses sem pagamento', () => {
    const orders = [
      order({ paid_at: at(2026, 6, 15), total_cents: 100 }), // julho
      order({ paid_at: at(2026, 11, 2), total_cents: 300 }), // dezembro
      order({ paid_at: at(2026, 5, 30), total_cents: 9999 }), // junho: fora da janela
    ];

    expect(earningsSeries(orders, 'month', now)).toEqual([
      { label: 'Jul', fullLabel: 'julho', cents: 100, current: false },
      { label: 'Ago', fullLabel: 'agosto', cents: 0, current: false },
      { label: 'Set', fullLabel: 'setembro', cents: 0, current: false },
      { label: 'Out', fullLabel: 'outubro', cents: 0, current: false },
      { label: 'Nov', fullLabel: 'novembro', cents: 0, current: false },
      { label: 'Dez', fullLabel: 'dezembro', cents: 300, current: true },
    ]);
  });

  it('no mês, volta para o ano anterior em janeiro', () => {
    const labels = earningsSeries([], 'month', new Date(2027, 0, 5)).map((item) => item.label);

    expect(labels).toEqual(['Ago', 'Set', 'Out', 'Nov', 'Dez', 'Jan']);
  });

  it('na semana, mostra cada dia de segunda a domingo e destaca hoje', () => {
    const orders = [
      order({ paid_at: at(2026, 11, 7, 0, 0), total_cents: 100 }), // segunda
      order({ paid_at: at(2026, 11, 9, 8, 0), total_cents: 200 }), // quarta
      order({ paid_at: at(2026, 11, 9, 18, 0), total_cents: 300 }), // quarta
      order({ paid_at: at(2026, 11, 13, 23, 59), total_cents: 400 }), // domingo
    ];

    const series = earningsSeries(orders, 'week', now);

    expect(series.map((item) => item.label)).toEqual(['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']);
    expect(series.map((item) => item.cents)).toEqual([100, 0, 500, 0, 0, 0, 400]);
    expect(series.map((item) => item.current)).toEqual([false, false, true, false, false, false, false]);
  });

  it('no domingo, ainda é a mesma semana que começou na segunda', () => {
    const sunday = new Date(2026, 11, 13, 23, 59);

    expect(periodLabel('week', sunday)).toBe('Semana de 7 a 13 de dezembro');
    expect(earningsSeries([], 'week', sunday)[6].current).toBe(true);
  });
});

describe('periodLabel', () => {
  it('nomeia o mês e a semana', () => {
    expect(periodLabel('month', now)).toBe('Dezembro de 2026');
    expect(periodLabel('week', now)).toBe('Semana de 7 a 13 de dezembro');
  });

  it('cita os dois meses quando a semana cruza a virada', () => {
    expect(periodLabel('week', new Date(2026, 11, 2))).toBe(
      'Semana de 30 de novembro a 6 de dezembro',
    );
  });
});

describe('previousPeriodName', () => {
  it('nomeia o período da comparação', () => {
    expect(previousPeriodName('month', now)).toBe('novembro');
    expect(previousPeriodName('month', new Date(2027, 0, 5))).toBe('dezembro');
    expect(previousPeriodName('week', now)).toBe('a semana passada');
  });
});

describe('buildSummary', () => {
  it('sem OS, ou só com excluídas, avisa que não há nada', () => {
    expect(buildSummary([], 'month', now).hasOrders).toBe(false);
    expect(buildSummary([order({ deleted: true })], 'month', now).hasOrders).toBe(false);
  });

  it('junta os cálculos e a variação com o período anterior', () => {
    const orders = [
      order({ paid_at: at(2026, 11, 2), total_cents: 15000 }),
      order({ paid_at: at(2026, 10, 2), total_cents: 10000 }),
    ];

    const summary = buildSummary(orders, 'month', now);

    expect(summary.hasOrders).toBe(true);
    expect(summary.received).toEqual({ cents: 15000, count: 1 });
    expect(summary.changePercent).toBe(50);
  });
});
