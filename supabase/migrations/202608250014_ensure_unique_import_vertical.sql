begin;

create unique index if not exists indice_unico_verticais_negocio_vertical
  on public.verticais_negocio (vertical);
create unique index if not exists indice_unico_oportunidades_chave_origem_importacao_completa
  on public.oportunidades (chave_origem_importacao);

commit;
