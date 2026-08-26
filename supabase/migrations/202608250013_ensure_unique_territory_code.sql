begin;

create unique index if not exists indice_unico_territorios_comerciais_codigo
  on public.territorios_comerciais (codigo);

commit;
