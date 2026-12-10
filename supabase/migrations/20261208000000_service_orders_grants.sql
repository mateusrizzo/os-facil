-- Projetos novos do Supabase não expõem à API tabelas criadas por SQL.
grant select, insert, update on table public.service_orders to authenticated;
