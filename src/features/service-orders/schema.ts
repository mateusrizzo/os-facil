import { z } from 'zod';

export const STATUSES = ['quote', 'scheduled', 'done', 'canceled'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  quote: 'Orçamento',
  scheduled: 'Agendada',
  done: 'Concluída',
  canceled: 'Cancelada',
};

const isoDate = z.iso.datetime({ offset: true, message: 'Data inválida.' });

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

// created_at vazio diz ao Legend-State que a OS ainda precisa de insert, não update.
export type ServiceOrder = ServiceOrderInput & {
  id: string;
  deleted: boolean;
  completed_at?: string | null;
  user_id?: string;
  created_at?: string;
  updated_at?: string;
};
