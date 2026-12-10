import { EMPTY_FORM, formFromOrder, parseForm, type FormValues } from '../form';
import type { ServiceOrder } from '../schema';

const filled: FormValues = {
  client_name: ' João Silva ',
  client_phone: '(11) 91234-5678',
  address: 'Rua das Flores, 100',
  description: 'Troca de disjuntor',
  amount: '1.250,50',
  status: 'done',
  scheduled_at: '2026-12-10T13:00:00.000Z',
};

describe('parseForm', () => {
  it('converte os campos de texto numa OS: centavos, telefone só com dígitos, nome sem espaços', () => {
    const result = parseForm(filled, null);

    expect(result).toEqual({
      ok: true,
      input: {
        client_name: 'João Silva',
        client_phone: '11912345678',
        address: 'Rua das Flores, 100',
        description: 'Troca de disjuntor',
        status: 'done',
        scheduled_at: '2026-12-10T13:00:00.000Z',
        paid_at: null,
        total_cents: 125050,
      },
    });
  });

  it('telefone vazio vira null e mantém o pagamento da OS editada', () => {
    const result = parseForm({ ...filled, client_phone: '  ' }, '2026-12-11T10:00:00.000Z');

    expect(result.ok && result.input.client_phone).toBeNull();
    expect(result.ok && result.input.paid_at).toBe('2026-12-11T10:00:00.000Z');
  });

  it('apaga o pagamento quando o status sai de Concluída', () => {
    const result = parseForm({ ...filled, status: 'scheduled' }, '2026-12-11T10:00:00.000Z');

    expect(result.ok && result.input.paid_at).toBeNull();
  });

  it('formulário vazio aponta o que falta em cada campo', () => {
    const result = parseForm(EMPTY_FORM, null);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.client_name).toBe('Informe o nome do cliente.');
    expect(result.errors.address).toBe('Informe o endereço do serviço.');
    expect(result.errors.amount).toBe('Informe o valor, como 150,00.');
    expect(result.errors.client_phone).toBeUndefined();
  });

  it('valor e telefone inválidos têm mensagem própria', () => {
    const result = parseForm({ ...filled, amount: '12,345', client_phone: '9999' }, null);

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.amount).toBe('Valor inválido. Use o formato 1.250,50.');
    expect(result.errors.client_phone).toMatch(/com DDD/);
  });
});

describe('formFromOrder', () => {
  it('prepara a OS salva para edição e volta igual ao salvar', () => {
    const order: ServiceOrder = {
      id: 'id-1',
      deleted: false,
      client_name: 'Ana',
      client_phone: '1132345678',
      address: 'Rua B, 2',
      description: '',
      status: 'scheduled',
      scheduled_at: null,
      paid_at: null,
      total_cents: 8000,
    };

    const values = formFromOrder(order);
    expect(values.client_phone).toBe('(11) 3234-5678');
    expect(values.amount).toBe('80,00');

    const result = parseForm(values, order.paid_at);
    expect(result.ok && result.input.total_cents).toBe(8000);
    expect(result.ok && result.input.client_phone).toBe('1132345678');
  });
});
