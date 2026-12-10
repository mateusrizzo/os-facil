alter table public.service_orders
  add column completed_at timestamptz;

-- OS já concluídas: o updated_at é a melhor aproximação da data de conclusão.
update public.service_orders
  set completed_at = updated_at
  where status = 'done';
