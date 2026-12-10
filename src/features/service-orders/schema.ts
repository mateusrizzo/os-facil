import { z } from 'zod';

// Mesmos valores e limites das constraints da tabela service_orders.
export const STATUSES = ['quote', 'scheduled', 'done', 'canceled'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  quote: 'Orçamento',
  scheduled: 'Agendada',
  done: 'Concluída',
  canceled: 'Cancelada',
};

// Datas em texto ISO, como o Supabase devolve. Assim nunca entra um Date no estado.
const isoDate = z.iso.datetime({ offset: true, message: 'Data inválida.' });

// O que o formulário envia. O valor já chega em centavos e o telefone só com dígitos.
export const serviceOrderSchema = z.object({
  client_name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do cliente.')
    .max(120, 'Use no máximo 120 caracteres.'),
  client_phone: z
    .string()
    .regex(/^\d{10,11}$/, 'Informe o telefone com DDD, como (11) 91234-5678.')
    .nullable(),
  address: z
    .string()
    .trim()
    .min(1, 'Informe o endereço do serviço.')
    .max(255, 'Use no máximo 255 caracteres.'),
  description: z.string().trim().max(2000, 'Use no máximo 2000 caracteres.'),
  status: z.enum(STATUSES, 'Escolha um status.'),
  scheduled_at: isoDate.nullable(),
  paid_at: isoDate.nullable(),
  total_cents: z
    .number('Informe o valor, como 150,00.')
    .int('Informe o valor em reais e centavos.')
    .min(0, 'O valor não pode ser negativo.')
    .max(2_147_483_647, 'Valor alto demais.'),
});

export type ServiceOrderInput = z.infer<typeof serviceOrderSchema>;

// A OS como fica no estado local. Os campos opcionais são preenchidos pelo
// servidor no primeiro sync: enquanto created_at estiver vazio, o Legend-State
// sabe que a OS ainda precisa ser criada (insert) e não atualizada.
//
// completed_at (ISO ou null, como o paid_at) fica fora do serviceOrderSchema
// porque o formulário não mostra nem envia esse campo: quem preenche é o
// módulo serviceOrders, conforme o status. É opcional porque OS salvas no
// aparelho antes da coluna existir podem ainda não ter o campo.
export type ServiceOrder = ServiceOrderInput & {
  id: string;
  deleted: boolean;
  completed_at?: string | null;
  user_id?: string;
  created_at?: string;
  updated_at?: string;
};
