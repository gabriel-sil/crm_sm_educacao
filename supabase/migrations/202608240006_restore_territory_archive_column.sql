-- O histórico remoto do projeto não continha esta coluna da migration-base,
-- embora ela faça parte do contrato de leitura do CRM.
alter table public.territorios_comerciais
  add column if not exists arquivado_em timestamptz,
  add column if not exists situacao text not null default 'active';

create index if not exists indice_territorios_comerciais_ativos
  on public.territorios_comerciais (situacao, nome)
  where arquivado_em is null;

notify pgrst, 'reload schema';
