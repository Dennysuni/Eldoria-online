insert into public.seguranca_config(chave,valor) values ('esfera_chance',0.003),('esfera_dias',7),('leilao_taxa',0.05),('leilao_max',12) on conflict (chave) do nothing;

create table public.esferas(
  id text primary key, ord smallint not null, nome text not null,
  dono uuid references public.personagens(id) on delete set null,
  dono_nome text, desde timestamptz, ate timestamptz);
alter table public.esferas enable row level security;
create index on public.esferas(dono);
insert into public.esferas(id,ord,nome) values
 ('ignis',1,'Ignis'),('venthar',2,'Venthar'),('aqualyn',3,'Aqualyn'),('terrakar',4,'Terrakar'),('umbryn',5,'Umbryn'),('luxmar',6,'Luxmar'),
 ('lunys',7,'Lunys'),('arkanthys',8,'Arkanthys'),('bestiar',9,'Bestiar'),('temporum',10,'Temporum'),('noctyra',11,'Noctyra'),('solaryon',12,'Solaryon');
create table public.esferas_hist(
  id bigint generated always as identity primary key, esfera text not null references public.esferas(id),
  personagem_id uuid references public.personagens(id) on delete set null,
  nome text not null, classe text, raca text, nivel int, dungeon text, em timestamptz not null default now(), ate timestamptz not null);
alter table public.esferas_hist enable row level security;
create index on public.esferas_hist(personagem_id);
create table public.esferas_tent(personagem_id uuid primary key references public.personagens(id) on delete cascade, em timestamptz not null default now(), n int not null default 0);
alter table public.esferas_tent enable row level security;

create or replace function public.esferas_json() returns jsonb language sql stable security definer set search_path to '' as $f$
 select jsonb_build_object('agora', floor(extract(epoch from now())*1000),
  'l', (select jsonb_agg(jsonb_build_object('id',e.id,'n',e.nome,
        'dono',case when e.ate>now() then e.dono_nome end,
        'desde',case when e.ate>now() then floor(extract(epoch from e.desde)*1000) end,
        'ate',case when e.ate>now() then floor(extract(epoch from e.ate)*1000) end) order by e.ord) from public.esferas e),
  'h', (select coalesce(jsonb_agg(z.j),'[]'::jsonb) from (select jsonb_build_object('e',h.esfera,'n',h.nome,'c',h.classe,'r',h.raca,'l',h.nivel,'em',floor(extract(epoch from h.em)*1000)) j from public.esferas_hist h order by h.id desc limit 100) z))
$f$;
create or replace function public.esferas_estado() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.personagens := public.g_pers(); m public.esferas;
begin
  select * into m from public.esferas where dono=p.id and ate>now() limit 1;
  return public.esferas_json() || jsonb_build_object('minha', case when m.id is not null then jsonb_build_object('id',m.id,'desde',floor(extract(epoch from m.desde)*1000),'ate',floor(extract(epoch from m.ate)*1000)) end);
end $f$;
create or replace function public.esfera_tentar(p_dg text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.personagens := public.g_pers(); t public.esferas_tent; e public.esferas; nt int;
begin
  insert into public.esferas_tent(personagem_id,em,n) values (p.id, now()-interval '1 hour',0) on conflict do nothing;
  select * into t from public.esferas_tent where personagem_id=p.id for update;
  nt := case when (t.em at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date then t.n else 0 end;
  if t.em > now()-interval '45 seconds' or nt>=60 then return jsonb_build_object('ok',false); end if;
  update public.esferas_tent set em=now(), n=nt+1 where personagem_id=p.id;
  if exists(select 1 from public.esferas where dono=p.id and ate>now()) then return jsonb_build_object('ok',false); end if;
  if random() >= public.cfg('esfera_chance') then return jsonb_build_object('ok',false); end if;
  select * into e from public.esferas where (ate is null or ate<=now()) order by random() limit 1 for update skip locked;
  if not found then return jsonb_build_object('ok',false); end if;
  update public.esferas set dono=p.id, dono_nome=p.nome, desde=now(), ate=now()+make_interval(days=>public.cfg('esfera_dias')::int) where id=e.id returning * into e;
  insert into public.esferas_hist(esfera,personagem_id,nome,classe,raca,nivel,dungeon,em,ate) values (e.id,p.id,p.nome,p.classe,p.raca,p.nivel,left(coalesce(p_dg,''),30),e.desde,e.ate);
  insert into public.feitos_log(personagem_id,nome,classe,nivel,e,v) values (p.id,p.nome,p.classe,p.nivel,'esfera',e.id);
  return jsonb_build_object('ok',true,'id',e.id,'desde',floor(extract(epoch from e.desde)*1000),'ate',floor(extract(epoch from e.ate)*1000));
end $f$;

create table public.leilao(
  id bigint generated always as identity primary key,
  vendedor uuid not null references public.personagens(id) on delete cascade, vn text not null,
  tipo text not null check (tipo in ('item','pocao','material')), item text not null, qtd int not null check (qtd between 1 and 9999),
  preco bigint not null check (preco between 1 and 50000000), em timestamptz not null default now(),
  comprador uuid references public.personagens(id) on delete set null, cn text, vendido_em timestamptz, pago boolean not null default false);
alter table public.leilao enable row level security;
create index on public.leilao(vendedor); create index on public.leilao(comprador);

create or replace function public.l_mexe(est jsonb, p_tipo text, p_item text, q int) returns jsonb language plpgsql immutable set search_path to '' as $f$
declare cam text := case p_tipo when 'pocao' then 'inv' else 'bag' end; n numeric; arr jsonb; i int; r jsonb;
begin
  if p_tipo='item' then
    arr := case when jsonb_typeof(est->'itens')='array' then est->'itens' else '[]'::jsonb end;
    for i in 1..abs(q) loop
      if q>0 then arr := arr || to_jsonb(p_item);
      else
        n := null;
        select o-1 into n from jsonb_array_elements_text(arr) with ordinality a(x,o) where x=p_item limit 1;
        if n is null then return null; end if;
        arr := arr - n::int;
      end if;
    end loop;
    return jsonb_set(est,'{itens}',arr,true);
  end if;
  r := case when jsonb_typeof(est->cam)='object' then est->cam else '{}'::jsonb end;
  n := coalesce((r->>p_item)::numeric,0)+q; if n<0 then return null; end if;
  return jsonb_set(est, array[cam], r || jsonb_build_object(p_item,n), true);
end $f$;
create or replace function public.leilao_anunciar(p_tipo text,p_item text,p_qtd int,p_preco bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.personagens := public.g_pers(); e jsonb; i bigint;
begin
  select * into p from public.personagens where id=p.id for update;
  if p_tipo is null or p_item is null or p_qtd is null or p_qtd<1 or p_qtd>9999 or (p_tipo='item' and p_qtd<>1) or p_preco is null or p_preco<1 or p_preco>50000000 then raise exception 'anuncio_invalido'; end if;
  if not exists(select 1 from public.itens_validos v where v.tipo=p_tipo and v.id=case when p_tipo='item' then regexp_replace(p_item,'(_(e[1-3]|f[1-3]x?))+$','') else p_item end) then raise exception 'anuncio_invalido'; end if;
  if (select count(*) from public.leilao where vendedor=p.id and vendido_em is null)>=public.cfg('leilao_max') then raise exception 'muitos_anuncios'; end if;
  e := public.l_mexe(p.estado,p_tipo,p_item,-p_qtd); if e is null then raise exception 'sem_item'; end if;
  update public.personagens set estado=e where id=p.id;
  insert into public.leilao(vendedor,vn,tipo,item,qtd,preco) values (p.id,p.nome,p_tipo,p_item,p_qtd,p_preco) returning id into i;
  return jsonb_build_object('id',i);
end $f$;
create or replace function public.leilao_listar() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.personagens := public.g_pers();
begin
  return jsonb_build_object(
   'l',(select coalesce(jsonb_agg(z.j),'[]'::jsonb) from (select jsonb_build_object('id',id,'vn',vn,'t',tipo,'it',item,'q',qtd,'pr',preco,'meu',vendedor=p.id) j from public.leilao where vendido_em is null order by (vendedor=p.id) desc, id desc limit 300) z),
   'rec',(select coalesce(sum(floor(preco*(1-public.cfg('leilao_taxa')))),0) from public.leilao where vendedor=p.id and vendido_em is not null and not pago));
end $f$;
create or replace function public.leilao_comprar(p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.personagens := public.g_pers(); l public.leilao;
begin
  select * into l from public.leilao where id=p_id for update;
  if not found or l.vendido_em is not null then raise exception 'ja_vendido'; end if;
  if exists(select 1 from public.personagens v where v.id=l.vendedor and v.user_id=p.user_id) then raise exception 'mesma_conta'; end if;
  select * into p from public.personagens where id=p.id for update;
  if p.ouro<l.preco then raise exception 'sem_ouro'; end if;
  update public.personagens set ouro=p.ouro-l.preco, estado=jsonb_set(public.l_mexe(p.estado,l.tipo,l.item,l.qtd),'{gold}',to_jsonb(p.ouro-l.preco)) where id=p.id;
  update public.leilao set comprador=p.id, cn=p.nome, vendido_em=now() where id=l.id;
  return jsonb_build_object('t',l.tipo,'it',l.item,'q',l.qtd,'pr',l.preco,'vn',l.vn);
end $f$;
create or replace function public.leilao_cancelar(p_id bigint) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.personagens := public.g_pers(); l public.leilao;
begin
  select * into l from public.leilao where id=p_id and vendedor=p.id for update;
  if not found or l.vendido_em is not null then raise exception 'ja_vendido'; end if;
  select * into p from public.personagens where id=p.id for update;
  update public.personagens set estado=public.l_mexe(p.estado,l.tipo,l.item,l.qtd) where id=p.id;
  delete from public.leilao where id=l.id;
  return jsonb_build_object('t',l.tipo,'it',l.item,'q',l.qtd);
end $f$;
create or replace function public.leilao_receber() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare p public.personagens := public.g_pers(); tot bigint; j jsonb;
begin
  select * into p from public.personagens where id=p.id for update;
  with u as (update public.leilao set pago=true where vendedor=p.id and vendido_em is not null and not pago returning *)
  select coalesce(sum(floor(u.preco*(1-public.cfg('leilao_taxa')))),0)::bigint, coalesce(jsonb_agg(jsonb_build_object('t',u.tipo,'it',u.item,'q',u.qtd,'pr',u.preco,'cn',u.cn)),'[]'::jsonb) into tot,j from u;
  if tot>0 then update public.personagens set ouro=p.ouro+tot, estado=jsonb_set(estado,'{gold}',to_jsonb(p.ouro+tot)) where id=p.id; end if;
  return jsonb_build_object('tot',tot,'l',j);
end $f$;

create unlogged table public.cidade_presenca(
  personagem_id uuid primary key references public.personagens(id) on delete cascade,
  mapa text not null, x int not null, y int not null, f smallint not null default 1, t text not null default '', au text not null default '', nc text not null default '', cb text not null default '', e jsonb not null default '{}', em timestamptz not null default now());
alter table public.cidade_presenca enable row level security;
create or replace function public.cidade_estar(p jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u public.personagens := public.g_pers(); m text := left(coalesce(p->>'m',''),16);
  eq jsonb := case when jsonb_typeof(p->'e')='object' and octet_length((p->'e')::text)<600 then p->'e' else '{}'::jsonb end;
  px int := case when jsonb_typeof(p->'x')='number' then least(6000,greatest(0,(p->>'x')::numeric))::int else 0 end;
  py int := case when jsonb_typeof(p->'y')='number' then least(6000,greatest(0,(p->>'y')::numeric))::int else 0 end;
begin
  if m='' then delete from public.cidade_presenca where personagem_id=u.id; return '[]'::jsonb; end if;
  insert into public.cidade_presenca as c (personagem_id,mapa,x,y,f,t,au,nc,cb,e,em)
  values (u.id,m,px,py,case when p->>'f'='-1' then -1 else 1 end,left(coalesce(p->>'t',''),28),left(coalesce(p->>'au',''),12),left(coalesce(p->>'nc',''),12),left(coalesce(p->>'cb',''),12),eq,now())
  on conflict (personagem_id) do update set mapa=excluded.mapa,x=excluded.x,y=excluded.y,f=excluded.f,t=excluded.t,au=excluded.au,nc=excluded.nc,cb=excluded.cb,e=excluded.e,em=now();
  return (select coalesce(jsonb_agg(z.j),'[]'::jsonb) from (select jsonb_build_object('k',substr(md5(c.personagem_id::text),1,10),'x',c.x,'y',c.y,'f',c.f,'t',c.t,'au',c.au,'nc',c.nc,'cb',c.cb,'e',c.e,'n',q.nome,'c',q.classe,'r',q.raca,'l',q.nivel,
     'gu',(select g.emblema||' '||g.nome from public.guilda_membros gm join public.guildas g on g.id=gm.guilda_id where gm.personagem_id=q.id),
     'esf',(select s.id from public.esferas s where s.dono=q.id and s.ate>now() limit 1)) j
    from public.cidade_presenca c join public.personagens q on q.id=c.personagem_id
    where c.mapa=m and c.em>now()-interval '12 seconds' and c.personagem_id<>u.id order by c.em desc limit 60) z);
end $f$;

create or replace function public.site_publico() returns jsonb language sql stable security definer set search_path to '' as $f$
 select jsonb_build_object(
  'rank',(select coalesce(jsonb_agg(z.j),'[]'::jsonb) from (select jsonb_build_object('n',nome,'c',classe,'r',raca,'l',nivel,'xp',xp) j from public.rank_publico order by xp desc limit 50) z),
  'guildas',(select coalesce(jsonb_agg(z.j),'[]'::jsonb) from (select jsonb_build_object('n',g.nome,'tag',g.tag,'emb',g.emblema,'nv',g.nivel,'xp',g.xp,'d',g.descricao,'m',(select count(*) from public.guilda_membros m where m.guilda_id=g.id)) j from public.guildas g order by g.xp desc limit 30) z),
  'esferas',public.esferas_json(),
  'online',(select count(*) from public.personagens where ativo and atualizado_em>now()-interval '3 minutes'),
  'total',(select count(*) from public.personagens))
$f$;

revoke all on function public.l_mexe(jsonb,text,text,int), public.esferas_json(), public.esferas_estado(), public.esfera_tentar(text), public.leilao_anunciar(text,text,int,bigint), public.leilao_listar(), public.leilao_comprar(bigint), public.leilao_cancelar(bigint), public.leilao_receber(), public.cidade_estar(jsonb), public.site_publico() from public, anon, authenticated;
grant execute on function public.esferas_estado(), public.esfera_tentar(text), public.leilao_anunciar(text,text,int,bigint), public.leilao_listar(), public.leilao_comprar(bigint), public.leilao_cancelar(bigint), public.leilao_receber(), public.cidade_estar(jsonb) to authenticated;
grant execute on function public.site_publico() to anon, authenticated;
insert into public.itens_validos(tipo,id) select 'item', x from unnest(array['varinha_osso','varinha_cristal','varinha_dragao','varinha_estelar','cajado_arcano','cajado_dragao','cajado_estelar','mt_aprendiz_corpo','mt_aprendiz_cabeca','mt_aprendiz_calcas','mt_aprendiz_pes','mt_arcanista_corpo','mt_arcanista_cabeca','mt_arcanista_calcas','mt_arcanista_pes','mt_arquimago_corpo','mt_arquimago_cabeca','mt_arquimago_calcas','mt_arquimago_pes','mtm_lua_corpo','mtm_lua_cabeca','mtm_lua_calcas','mtm_lua_pes','mtm_rubro_corpo','mtm_rubro_cabeca','mtm_rubro_calcas','mtm_rubro_pes','mtm_eclipse_corpo','mtm_eclipse_cabeca','mtm_eclipse_calcas','mtm_eclipse_pes','mtm_anciaos_corpo','mtm_anciaos_cabeca','mtm_anciaos_calcas','mtm_anciaos_pes','varinha_m1','varinha_osso_m1','varinha_cristal_m1','varinha_dragao_m1','varinha_estelar_m1','cajado_arcano_m1','cajado_dragao_m1','cajado_estelar_m1','mt_aprendiz_corpo_m1','mt_aprendiz_cabeca_m1','mt_aprendiz_calcas_m1','mt_aprendiz_pes_m1','mt_arcanista_corpo_m1','mt_arcanista_cabeca_m1','mt_arcanista_calcas_m1','mt_arcanista_pes_m1','mt_arquimago_corpo_m1','mt_arquimago_cabeca_m1','mt_arquimago_calcas_m1','mt_arquimago_pes_m1','varinha_m2','varinha_r3p','varinha_r3f','varinha_m4','varinha_m5','varinha_osso_m2','varinha_osso_r3p','varinha_osso_r3f','varinha_osso_m4','varinha_osso_m5','varinha_cristal_m2','varinha_cristal_r3p','varinha_cristal_r3f','varinha_cristal_m4','varinha_cristal_m5','varinha_dragao_m2','varinha_dragao_r3p','varinha_dragao_r3f','varinha_dragao_m4','varinha_dragao_m5','varinha_estelar_m2','varinha_estelar_r3p','varinha_estelar_r3f','varinha_estelar_m4','varinha_estelar_m5','cajado_arcano_m2','cajado_arcano_r3p','cajado_arcano_r3f','cajado_arcano_m4','cajado_arcano_m5','cajado_dragao_m2','cajado_dragao_r3p','cajado_dragao_r3f','cajado_dragao_m4','cajado_dragao_m5','cajado_estelar_m2','cajado_estelar_r3p','cajado_estelar_r3f','cajado_estelar_m4','cajado_estelar_m5']) x where not exists(select 1 from public.itens_validos v where v.tipo='item' and v.id=x);
