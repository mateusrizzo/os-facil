// Converte o que está nos campos do formulário (texto) em uma OS válida, e o
// caminho inverso para a edição. Funções puras, testadas.
import { z } from 'zod';

import { formatCents, parseMoneyToCents } from '../../lib/money';
import { formatPhone, normalizePhone } from '../../lib/phone';
import { serviceOrderSchema, type ServiceOrder, type ServiceOrderInput, type Status } from './schema';

export type FormValues = {
  client_name: string;
  client_phone: string;
  address: string;
  description: string;
  amount: string;
  status: Status;
  scheduled_at: string | null;
};

export type FormErrors = Partial<Record<keyof FormValues, string>>;

export const EMPTY_FORM: FormValues = {
  client_name: '',
  client_phone: '',
  address: '',
  description: '',
  amount: '',
  status: 'quote',
  scheduled_at: null,
};

export function formFromOrder(order: ServiceOrder): FormValues {
  return {
    client_name: order.client_name,
    client_phone: order.client_phone ? formatPhone(order.client_phone) : '',
    address: order.address,
    description: order.description,
    // "1.250,50", sem o "R$ ", para editar.
    amount: formatCents(order.total_cents).replace('R$ ', ''),
    status: order.status,
    scheduled_at: order.scheduled_at,
  };
}

type ParseResult = { ok: true; input: ServiceOrderInput } | { ok: false; errors: FormErrors };

// paidAt vem da OS que está sendo editada (o pagamento é marcado por outro botão).
// Regra: só OS concluída pode estar paga. Se o status sair de "Concluída", o
// pagamento é apagado, para nunca existir OS paga e agendada ao mesmo tempo.
export function parseForm(values: FormValues, paidAt: string | null): ParseResult {
  const errors: FormErrors = {};

  const totalCents = values.amount.trim() === '' ? null : parseMoneyToCents(values.amount);
  if (values.amount.trim() === '') {
    errors.amount = 'Informe o valor, como 150,00.';
  } else if (totalCents === null) {
    errors.amount = 'Valor inválido. Use o formato 1.250,50.';
  }

  const phone = normalizePhone(values.client_phone);
  const result = serviceOrderSchema.safeParse({
    client_name: values.client_name,
    client_phone: phone === '' ? null : phone,
    address: values.address,
    description: values.description,
    status: values.status,
    scheduled_at: values.scheduled_at,
    paid_at: values.status === 'done' ? paidAt : null,
    total_cents: totalCents ?? 0,
  });

  if (!result.success) {
    const fieldErrors = z.flattenError(result.error).fieldErrors;
    errors.client_name = fieldErrors.client_name?.[0];
    errors.client_phone = fieldErrors.client_phone?.[0];
    errors.address = fieldErrors.address?.[0];
    errors.description = fieldErrors.description?.[0];
    errors.status = fieldErrors.status?.[0];
    errors.scheduled_at = fieldErrors.scheduled_at?.[0];
    errors.amount = errors.amount ?? fieldErrors.total_cents?.[0];
  }

  const hasErrors = Object.values(errors).some(Boolean);
  if (!result.success || hasErrors) {
    return { ok: false, errors };
  }
  return { ok: true, input: result.data };
}
