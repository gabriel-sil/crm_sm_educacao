begin;

create unique index if not exists indice_unico_regioes_comerciais_codigo_completa
  on public.regioes_comerciais (codigo);

commit;
