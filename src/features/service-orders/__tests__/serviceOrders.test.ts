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
    const id = serviceOrders.create({ ...input, status: 'quote' });

    expect(id).toBe('uuid-1');
    expect(serviceOrders.getById(id)).toEqual({
      ...input,
      status: 'quote',
      id,
      deleted: false,
      completed_at: null,
    });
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

  // Uma edição com vários campos tem que virar uma mudança só. Com várias, o
  // Legend-State deixa todas menos uma presas como pendência ("Não enviada").
  it('edita vários campos numa mudança só', () => {
    const id = serviceOrders.create({ ...input, status: 'scheduled' });
    const changeCounts: number[] = [];
    const stop = mockStore$.onChange(({ changes }) => changeCounts.push(changes.length));

    serviceOrders.update(id, { ...input, client_name: 'João Souza', total_cents: 20000 });
    stop();

    expect(changeCounts).toEqual([1]);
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

  describe('completed_at', () => {
    const monday = new Date('2026-12-07T12:00:00.000Z');
    const tuesday = new Date('2026-12-08T12:00:00.000Z');

    it('cria já concluída com a hora atual', () => {
      const id = serviceOrders.create(input, monday);

      expect(serviceOrders.getById(id)?.completed_at).toBe(monday.toISOString());
    });

    it('preenche com a hora atual quando a edição passa para Concluída', () => {
      const id = serviceOrders.create({ ...input, status: 'scheduled' }, monday);
      expect(serviceOrders.getById(id)?.completed_at).toBeNull();

      serviceOrders.update(id, { ...input, status: 'done' }, tuesday);

      expect(serviceOrders.getById(id)?.completed_at).toBe(tuesday.toISOString());
    });

    it('limpa quando a edição tira a OS de Concluída', () => {
      const id = serviceOrders.create(input, monday);

      serviceOrders.update(id, { ...input, status: 'scheduled' }, tuesday);

      expect(serviceOrders.getById(id)?.completed_at).toBeNull();
    });

    it('mantém a data original quando a OS continua Concluída', () => {
      const id = serviceOrders.create(input, monday);

      serviceOrders.update(id, { ...input, total_cents: 20000 }, tuesday);

      expect(serviceOrders.getById(id)?.completed_at).toBe(monday.toISOString());
    });
  });
});
