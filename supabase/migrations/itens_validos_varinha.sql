insert into public.itens_validos (tipo, id)
select 'item', v from unnest(array['varinha','varinha_m1','varinha_m2','varinha_r3p','varinha_r3f']) v
where not exists (select 1 from public.itens_validos i where i.tipo='item' and i.id=v);
