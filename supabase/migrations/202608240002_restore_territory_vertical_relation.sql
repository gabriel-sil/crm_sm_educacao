-- A versão remota da migração 202608210008 foi registrada com uma estrutura
-- anterior de territórios: ela não contém a relação vertical_negocio_id que o
-- CRM consulta. Esta correção preserva os territórios existentes e recompõe
-- apenas os campos exigidos pelo contrato atual da API.
alter table public.territorios_comerciais
  add column if not exists nome text,
  add column if not exists vertical_negocio_id uuid,
  add column if not exists situacao text not null default 'active',
  add column if not exists arquivado_em timestamptz,
  add column if not exists criado_por uuid,
  add column if not exists atualizado_por uuid,
  add column if not exists versao_registro bigint not null default 1;

do $$
declare
  vertical_contrato_id uuid;
begin
  select id
    into vertical_contrato_id
  from public.verticais_negocio
  where vertical = 'Contrato'
  order by criado_em, id
  limit 1;

  if vertical_contrato_id is null then
    insert into public.verticais_negocio (vertical)
    values ('Contrato')
    returning id into vertical_contrato_id;
  end if;

  update public.territorios_comerciais
  set nome = coalesce(nullif(nome, ''), codigo),
      vertical_negocio_id = coalesce(vertical_negocio_id, vertical_contrato_id),
      situacao = coalesce(situacao, 'active'),
      versao_registro = coalesce(versao_registro, 1);

  alter table public.territorios_comerciais
    alter column nome set not null,
    alter column vertical_negocio_id set not null,
    alter column situacao set not null,
    alter column versao_registro set not null;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.territorios_comerciais'::regclass
      and contype = 'f'
      and confrelid = 'public.verticais_negocio'::regclass
  ) then
    alter table public.territorios_comerciais
      add constraint chave_estrangeira_territorios_comerciais_vertical_negocio_id
      foreign key (vertical_negocio_id) references public.verticais_negocio(id);
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.territorios_comerciais'::regclass
      and conname = 'chave_estrangeira_territorios_comerciais_criado_por'
  ) then
    alter table public.territorios_comerciais
      add constraint chave_estrangeira_territorios_comerciais_criado_por
      foreign key (criado_por) references public.perfis_usuarios(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.territorios_comerciais'::regclass
      and conname = 'chave_estrangeira_territorios_comerciais_atualizado_por'
  ) then
    alter table public.territorios_comerciais
      add constraint chave_estrangeira_territorios_comerciais_atualizado_por
      foreign key (atualizado_por) references public.perfis_usuarios(id) on delete set null;
  end if;
end;
$$;

notify pgrst, 'reload schema';
