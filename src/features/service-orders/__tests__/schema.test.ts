import { serviceOrderSchema, type ServiceOrderInput } from '../schema';

const valid: ServiceOrderInput = {
  client_name: 'João Silva',
  client_phone: '11912345678',
  address: 'Rua das Flores, 100',
  description: 'Troca de disjuntor',
  status: 'quote',
  scheduled_at: '2026-12-10T13:00:00.000Z',
  paid_at: null,
  total_cents: 15000,
};

function errorsFor(input: unknown) {
  const result = serviceOrderSchema.safeParse(input);
  return result.success ? {} : result.error.flatten().fieldErrors;
}

describe('serviceOrderSchema', () => {
  it('aceita uma OS completa', () => {
    expect(serviceOrderSchema.safeParse(valid).success).toBe(true);
  });

  it('aceita telefone vazio e data no formato do Supabase', () => {
    const result = serviceOrderSchema.safeParse({
      ...valid,
      client_phone: null,
      scheduled_at: '2026-12-10T13:00:00+00:00',
    });
    expect(result.success).toBe(true);
  });

  it('tira espaços das pontas do nome', () => {
    expect(serviceOrderSchema.parse({ ...valid, client_name: '  Ana  ' }).client_name).toBe('Ana');
  });

  it('exige nome e endereço, com mensagem em português', () => {
    const errors = errorsFor({ ...valid, client_name: '   ', address: '' });
    expect(errors.client_name?.[0]).toBe('Informe o nome do cliente.');
    expect(errors.address?.[0]).toBe('Informe o endereço do serviço.');
  });

  it('respeita os limites do banco', () => {
    const errors = errorsFor({
      ...valid,
      client_name: 'a'.repeat(121),
      address: 'a'.repeat(256),
      description: 'a'.repeat(2001),
    });
    expect(errors.client_name).toBeDefined();
    expect(errors.address).toBeDefined();
    expect(errors.description).toBeDefined();
  });

  it.each(['1234', '119123456789', '(11) 91234-5678'])('recusa telefone "%s"', (phone) => {
    expect(errorsFor({ ...valid, client_phone: phone }).client_phone).toBeDefined();
  });

  it('recusa status fora da lista', () => {
    expect(errorsFor({ ...valid, status: 'paid' }).status?.[0]).toBe('Escolha um status.');
  });

  it.each([-1, 10.5])('recusa valor %d', (cents) => {
    expect(errorsFor({ ...valid, total_cents: cents }).total_cents).toBeDefined();
  });

  it('recusa data inválida', () => {
    expect(errorsFor({ ...valid, scheduled_at: '10/12/2026' }).scheduled_at).toBeDefined();
  });
});
