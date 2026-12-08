-- Projetos novos do Supabase não expõem automaticamente à API as tabelas
-- criadas por SQL. Sem estes privilégios, o app recebe
-- "permission denied for table service_orders" mesmo com as policies de RLS.
--
-- Só o usuário logado (authenticated) recebe acesso, e só ao que o app usa:
-- ler, criar e editar. Sem DELETE, porque excluir é soft delete (deleted = true).
-- Quem pode ver e mexer em cada linha continua sendo decidido pelo RLS.
grant select, insert, update on table public.service_orders to authenticated;
