-- v83: novas classes (Bárbaro, Ladino, Druida, Patrulheiro). Só amplia a lista aceita na criação do personagem.
create or replace function public.criar_personagem(p_nome text, p_classe text, p_raca text, p_estado jsonb)
returns public.personagens
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); nm text := btrim(coalesce(p_nome, '')); chave text; r public.personagens;
begin
  if uid is null then raise exception 'nao_autenticado'; end if;
  if char_length(nm) not between 3 and 16 then raise exception 'nome_invalido'; end if;
  chave := public.nome_chave(nm);
  if char_length(chave) < 3 then raise exception 'nome_invalido'; end if;
  if coalesce(p_classe, '') not in ('guerreiro','paladino','mago','clerigo','barbaro','ladino','druida','patrulheiro') then raise exception 'classe_invalida'; end if;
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

