-- Data em que a OS foi concluída, usada pela tela de Resumo.
-- O updated_at não serve para isso: ele muda a cada edição.
-- Quem preenche é o app (módulo serviceOrders): vira a hora atual quando a OS
-- passa para "Concluída" e volta a null quando sai desse status.
alter table public.service_orders
  add column completed_at timestamptz;  -- null = não concluída

-- OS que já estavam concluídas antes desta coluna existir: não há como saber a
-- data real da conclusão, então usamos o updated_at como aproximação (é a data
-- da última edição, que costuma ser a própria conclusão ou o pagamento).
--
-- No SET, updated_at ainda é o valor antigo da linha. Depois o trigger
-- service_orders_handle_times troca o updated_at para now(). Isso é bom aqui:
-- como o app busca só o que mudou desde o último sync (changesSince), é essa
-- mudança no updated_at que faz os aparelhos receberem o completed_at novo.
update public.service_orders
  set completed_at = updated_at
  where status = 'done';
