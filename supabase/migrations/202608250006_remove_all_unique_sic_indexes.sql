begin;

do $$
declare
  indice regclass;
begin
  for indice in
    select indice_catalogo.indexrelid::regclass
    from pg_catalog.pg_index indice_catalogo
    where indice_catalogo.indrelid = 'public.escolas'::regclass
      and indice_catalogo.indisunique
      and indice_catalogo.indnkeyatts = 1
      and (
        select atributo.attname
        from pg_catalog.pg_attribute atributo
        where atributo.attrelid = indice_catalogo.indrelid
          and atributo.attnum = indice_catalogo.indkey[0]
      ) = 'codigo_sic'
  loop
    execute format('drop index if exists %s', indice);
  end loop;
end;
$$;

create index if not exists indice_escolas_codigo_sic
  on public.escolas (upper(codigo_sic))
  where codigo_sic is not null;

commit;
