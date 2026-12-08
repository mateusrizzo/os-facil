import { matchesQuery, pendingIdsFrom, selectOrders, type Filter } from '../filters';
import type { ServiceOrder } from '../schema';

function order(overrides: Partial<ServiceOrder>): ServiceOrder {
  return {
    id: 'id',
    client_name: 'Cliente',
    client_phone: null,
    address: 'Rua A, 1',
    description: '',
    status: 'quote',
    scheduled_at: null,
    paid_at: null,
    total_cents: 0,
    deleted: false,
    created_at: '2026-12-01T10:00:00+00:00',
    ...overrides,
  };
}

const orders: Record<string, ServiceOrder> = {
  quote: order({ id: 'quote', status: 'quote', created_at: '2026-12-01T10:00:00+00:00' }),
  scheduled: order({ id: 'scheduled', status: 'scheduled', created_at: '2026-12-02T10:00:00+00:00' }),
  donePaid: order({
    id: 'donePaid',
    status: 'done',
    paid_at: '2026-12-05T10:00:00+00:00',
    created_at: '2026-12-03T10:00:00+00:00',
  }),
  doneUnpaid: order({ id: 'doneUnpaid', status: 'done', created_at: '2026-12-04T10:00:00+00:00' }),
  canceled: order({ id: 'canceled', status: 'canceled', created_at: '2026-12-05T10:00:00+00:00' }),
  deleted: order({ id: 'deleted', status: 'done', deleted: true }),
};

function idsFor(filter: Filter, query = '') {
  return selectOrders(orders, filter, query).map((o) => o.id);
}

describe('filtros', () => {
  it('Todas mostra tudo menos as excluídas, mais recentes primeiro', () => {
    expect(idsFor('all')).toEqual(['canceled', 'doneUnpaid', 'donePaid', 'scheduled', 'quote']);
  });

  it.each<[Filter, string[]]>([
    ['quote', ['quote']],
    ['scheduled', ['scheduled']],
    ['done', ['doneUnpaid', 'donePaid']],
    ['canceled', ['canceled']],
  ])('%s mostra só esse status', (filter, ids) => {
    expect(idsFor(filter)).toEqual(ids);
  });

  it('A receber mostra só concluídas sem pagamento', () => {
    expect(idsFor('toReceive')).toEqual(['doneUnpaid']);
  });

  it('OS ainda não enviada (sem created_at) vai para o topo', () => {
    const withNew = { ...orders, novo: order({ id: 'novo', created_at: undefined }) };
    expect(selectOrders(withNew, 'all', '')[0].id).toBe('novo');
  });
});

describe('busca', () => {
  const joao = order({
    client_name: 'João Conceição',
    client_phone: '11912345678',
    address: 'Av. São João, 500',
  });

  it.each(['joao', 'JOÃO', 'conceicao', 'sao joao', '  joão  '])('"%s" acha pelo nome ou endereço', (q) => {
    expect(matchesQuery(joao, q)).toBe(true);
  });

  it.each(['91234', '(11) 91234-5678', '11 9123'])('"%s" acha pelo telefone', (q) => {
    expect(matchesQuery(joao, q)).toBe(true);
  });

  it('não acha o que não está na OS', () => {
    expect(matchesQuery(joao, 'maria')).toBe(false);
    expect(matchesQuery(joao, '4444')).toBe(false);
  });

  it('OS sem telefone não quebra a busca por número', () => {
    expect(matchesQuery(order({ client_phone: null }), '119')).toBe(false);
  });

  it('busca e filtro juntos', () => {
    const list = { ...orders, joao: order({ ...joao, id: 'joao', status: 'done' }) };
    expect(selectOrders(list, 'toReceive', 'joao').map((o) => o.id)).toEqual(['joao']);
    expect(selectOrders(list, 'quote', 'joao')).toEqual([]);
  });
});

describe('pendingIdsFrom', () => {
  it('extrai o id do caminho de cada alteração pendente', () => {
    expect(pendingIdsFrom({ a: {}, 'b/status': {}, 'b/paid_at': {} })).toEqual(new Set(['a', 'b']));
    expect(pendingIdsFrom(undefined)).toEqual(new Set());
  });
});
