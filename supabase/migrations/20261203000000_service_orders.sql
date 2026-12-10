create table public.service_orders (
  id            uuid primary key,  -- gerado no app (generateId), permite criar offline
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_name   text not null check (char_length(client_name) between 1 and 120),
  client_phone  text check (client_phone ~ '^[0-9]{10,11}$'),
  address       text not null check (char_length(address) between 1 and 255),
  description   text not null default '' check (char_length(description) <= 2000),
  status        text not null default 'quote'
                  check (status in ('quote', 'scheduled', 'done', 'canceled')),
  scheduled_at  timestamptz,
  paid_at       timestamptz,
  total_cents   integer not null default 0 check (total_cents >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted       boolean not null default false
);

create index service_orders_user_updated_idx
  on public.service_orders (user_id, updated_at);

alter table public.service_orders enable row level security;

create policy "service_orders_select_own" on public.service_orders
  for select to authenticated using (user_id = (select auth.uid()));

create policy "service_orders_insert_own" on public.service_orders
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "service_orders_update_own" on public.service_orders
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Sem policy de DELETE de propósito: excluir é marcar deleted = true.

create or replace function public.service_orders_handle_times()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (tg_op = 'INSERT') then
    new.created_at := now();
    new.updated_at := now();
  elsif (tg_op = 'UPDATE') then
    new.created_at := old.created_at;
    new.user_id := old.user_id;  -- uma OS nunca troca de dono
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger service_orders_handle_times
  before insert or update on public.service_orders
  for each row execute function public.service_orders_handle_times();
