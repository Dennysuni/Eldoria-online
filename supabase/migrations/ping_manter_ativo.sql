-- Usada por .github/workflows/supabase-keepalive.yml. Só devolve a hora; não lê nenhuma tabela.
create or replace function public.ping()
returns timestamptz
language sql
stable
security invoker
set search_path = ''
as $$ select pg_catalog.now() $$;
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon;
