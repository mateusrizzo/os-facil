// Testa as operações do módulo sobre um observable comum, sem sync: o envio ao
// Supabase é responsabilidade do Legend-State e fica no roteiro manual.
import { observable } from '@legendapp/state';

import { selectOrders } from '../filters';
import type { ServiceOrder, ServiceOrderInput } from '../schema';
import * as serviceOrders from '../serviceOrders';

const mockStore$ = observable<Record<string, ServiceOrder>>({});

jest.mock('../store', () => ({
  getServiceOrders$: () => mockStore$,
}));

let mockUuid = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: () => `uuid-${++mockUuid}`,
}));

const input: ServiceOrderInput = {
  client_name: 'João Silva',
  client_phone: '11912345678',
  address: 'Rua das Flores, 100',
  description: 'Troca de disjuntor',
  status: 'done',
  scheduled_at: null,
  paid_at: null,
  total_cents: 15000,
};

beforeEach(() => {
  mockStore$.set({});
  mockUuid = 0;
});

describe('módulo serviceOrders', () => {
  it('cria com id do app, sem created_at, para o sync saber que é um insert', () => {
    const id = serviceOrders.create(input);

    expect(id).toBe('uuid-1');
    expect(serviceOrders.getById(id)).toEqual({ ...input, id, deleted: false });
    expect(serviceOrders.getById(id)?.created_at).toBeUndefined();
  });

  it('edita só os campos do formulário e mantém o resto', () => {
    const id = serviceOrders.create(input);
    mockStore$[id].created_at.set('2026-12-01T10:00:00+00:00');

    serviceOrders.update(id, { ...input, client_name: 'João Souza', total_cents: 20000 });

    expect(serviceOrders.getById(id)).toMatchObject({
      client_name: 'João Souza',
      total_cents: 20000,
      created_at: '2026-12-01T10:00:00+00:00',
    });
  });

  it('exclui tirando da lista', () => {
    const id = serviceOrders.create(input);

    serviceOrders.remove(id);

    expect(selectOrders(mockStore$.get(), 'all', '')).toEqual([]);
  });

  it('marcar como pago tira do filtro A receber', () => {
    const id = serviceOrders.create(input);
    expect(selectOrders(mockStore$.get(), 'toReceive', '').map((o) => o.id)).toEqual([id]);

    serviceOrders.markAsPaid(id, new Date('2026-12-08T15:00:00.000Z'));

    expect(serviceOrders.getById(id)?.paid_at).toBe('2026-12-08T15:00:00.000Z');
    expect(selectOrders(mockStore$.get(), 'toReceive', '')).toEqual([]);
  });
});
