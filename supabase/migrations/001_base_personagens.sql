-- Eldória Online — migração 001: personagens, inventário, rank e nomes únicos
-- Regras: RLS ligada em tudo; o jogador só LÊ o que é dele; toda escrita passa por funções (security definer).

create extension if not exists unaccent with schema extensions;

-- "Aragórn", " ARAGORN " e "aragorn" geram a mesma chave -> mesmo nome
create or replace function public.nome_chave(p text) returns text
language sql stable set search_path = '' as $$
  select lower(regexp_replace(extensions.unaccent(coalesce(p,'')), '[^a-zA-Z0-9]', '', 'g'))
$$;

create table public.personagens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 3 and 16),
  nome_key text not null check (char_length(nome_key) >= 3),
  classe text not null,
  raca text not null default '',
  nivel int not null default 1 check (nivel between 1 and 50),
  xp bigint not null default 0 check (xp >= 0),
  ouro bigint not null default 0 check (ouro >= 0),
  estado jsonb not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create unique index personagens_nome_key_uq on public.personagens (nome_key);

create table public.rank_publico (
  personagem_id uuid primary key references public.personagens(id) on delete cascade,
  nome text not null,
  classe text not null,
  raca text not null default '',
  nivel int not null,
  xp bigint not null,
  atualizado_em timestamptz not null default now()
);
create index rank_publico_ordem on public.rank_publico (nivel desc, xp desc);

create table public.inventario (
  id bigint generated always as identity primary key,
  personagem_id uuid not null references public.personagens(id) on delete cascade,
  tipo text not null check (tipo in ('pocao','material','item','equip')),
  item_id text not null,
  slot text,
  qtd int not null check (qtd > 0)
);
create unique index inventario_uq on public.inventario (personagem_id, tipo, item_id, coalesce(slot,''));

alter table public.personagens enable row level security;
alter table public.rank_publico enable row level security;
alter table public.inventario enable row level security;

create policy ver_proprio on public.personagens for select to authenticated
  using (user_id = (select auth.uid()));
create policy ver_proprio_inv on public.inventario for select to authenticated
  using (personagem_id in (select id from public.personagens where user_id = (select auth.uid())));
create policy rank_leitura on public.rank_publico for select to authenticated using (true);

revoke all on public.personagens, public.rank_publico, public.inventario from anon, authenticated;
grant select on public.personagens, public.rank_publico, public.inventario to authenticated;

-- Reconstrói rank e inventário a partir do estado salvo (uso interno)
create or replace function public.sincronizar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.personagens; inv jsonb; bag jsonb; itens jsonb; eq jsonb;
begin
  select * into r from public.personagens where id = p_id;
  if not found then return; end if;
  insert into public.rank_publico (personagem_id, nome, classe, raca, nivel, xp, atualizado_em)
  values (r.id, r.nome, r.classe, r.raca, r.nivel, r.xp, now())
  on conflict (personagem_id) do update
    set nome = excluded.nome, classe = excluded.classe, raca = excluded.raca,
        nivel = excluded.nivel, xp = excluded.xp, atualizado_em = now();
  inv   := case when jsonb_typeof(r.estado->'inv')   = 'object' then r.estado->'inv'   else '{}'::jsonb end;
  bag   := case when jsonb_typeof(r.estado->'bag')   = 'object' then r.estado->'bag'   else '{}'::jsonb end;
  eq    := case when jsonb_typeof(r.estado->'equip') = 'object' then r.estado->'equip' else '{}'::jsonb end;
  itens := case when jsonb_typeof(r.estado->'itens') = 'array'  then r.estado->'itens' else '[]'::jsonb end;
  delete from public.inventario where personagem_id = p_id;
  insert into public.inventario (personagem_id, tipo, item_id, slot, qtd)
  select p_id, 'pocao', k, null, v::int from jsonb_each_text(inv) as t(k, v)
    where case when v ~ '^[0-9]{1,9}$' then v::int > 0 else false end
  union all
  select p_id, 'material', k, null, v::int from jsonb_each_text(bag) as t(k, v)
    where case when v ~ '^[0-9]{1,9}$' then v::int > 0 else false end
  union all
  select p_id, 'item', x, null, count(*)::int from jsonb_array_elements_text(itens) as a(x) group by x
  union all
  select p_id, 'equip', v, k, 1 from jsonb_each_text(eq) as t(k, v) where v is not null and v <> '';
end $$;

create or replace function public.nome_disponivel(p_nome text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare chave text := public.nome_chave(p_nome);
begin
  if auth.uid() is null then raise exception 'nao_autenticado'; end if;
  return char_length(chave) >= 3 and not exists (select 1 from public.personagens where nome_key = chave);
end $$;

create or replace function public.criar_personagem(p_nome text, p_classe text, p_raca text, p_estado jsonb)
returns public.personagens
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); nm text := btrim(coalesce(p_nome, '')); chave text; r public.personagens;
begin
  if uid is null then raise exception 'nao_autenticado'; end if;
  if char_length(nm) not between 3 and 16 then raise exception 'nome_invalido'; end if;
  chave := public.nome_chave(nm);
  if char_length(chave) < 3 then raise exception 'nome_invalido'; end if;
  if coalesce(p_classe, '') not in ('guerreiro','paladino','mago','clerigo') then raise exception 'classe_invalida'; end if;
  if coalesce(p_raca, '') !~ '^[a-z]{0,20}$' then raise exception 'raca_invalida'; end if;
  if p_estado is null or jsonb_typeof(p_estado) <> 'object' or octet_length(p_estado::text) > 200000 then raise exception 'estado_invalido'; end if;
  if coalesce((p_estado->>'lvl')::int, 0) <> 1 or coalesce((p_estado->>'xp')::bigint, -1) <> 0
     or coalesce((p_estado->>'gold')::bigint, -1) <> 0 then raise exception 'estado_inicial_invalido'; end if;
  begin
    insert into public.personagens (user_id, nome, nome_key, classe, raca, estado)
    values (uid, nm, chave, p_classe, coalesce(p_raca, ''),
            p_estado || jsonb_build_object('nome', nm, 'classe', p_classe, 'raca', coalesce(p_raca, '')))
    returning * into r;
  exception when unique_violation then
    if exists (select 1 from public.personagens where user_id = uid) then raise exception 'personagem_ja_existe'; end if;
    raise exception 'nome_em_uso';
  end;
  perform public.sincronizar(r.id);
  return r;
end $$;

-- ETAPA 1 (confia no cliente, só com limites básicos). A validação de ouro/XP/drops no servidor vem na etapa do Worker.
create or replace function public.salvar_personagem(p_estado jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r public.personagens; nv int; xpn bigint; ou bigint;
begin
  if uid is null then raise exception 'nao_autenticado'; end if;
  select * into r from public.personagens where user_id = uid for update;
  if not found then raise exception 'sem_personagem'; end if;
  if p_estado is null or jsonb_typeof(p_estado) <> 'object' or octet_length(p_estado::text) > 200000 then raise exception 'estado_invalido'; end if;
  nv  := (p_estado->>'lvl')::int;
  xpn := coalesce((p_estado->>'xp')::bigint, 0);
  ou  := coalesce((p_estado->>'gold')::bigint, 0);
  if nv is null or nv < r.nivel or nv > 50 then raise exception 'nivel_invalido'; end if;
  if xpn < 0 or ou < 0 then raise exception 'valores_invalidos'; end if;
  update public.personagens
     set estado = p_estado || jsonb_build_object('nome', r.nome, 'classe', r.classe, 'raca', r.raca),
         nivel = nv, xp = xpn, ouro = ou, atualizado_em = now()
   where id = r.id;
  perform public.sincronizar(r.id);
end $$;

create or replace function public.apagar_personagem() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'nao_autenticado'; end if;
  delete from public.personagens where user_id = auth.uid();
end $$;

revoke all on function public.nome_chave(text), public.sincronizar(uuid), public.nome_disponivel(text),
  public.criar_personagem(text, text, text, jsonb), public.salvar_personagem(jsonb), public.apagar_personagem()
  from public, anon, authenticated;
grant execute on function public.nome_disponivel(text), public.criar_personagem(text, text, text, jsonb),
  public.salvar_personagem(jsonb), public.apagar_personagem() to authenticated;
