begin;

-- Garante um território técnico para dados antigos que ainda precisam de revisão.
insert into public.regioes_comerciais (codigo, nome)
values ('A_DEFINIR', 'A definir')
on conflict (codigo) do update set nome = excluded.nome;

insert into public.verticais_negocio (vertical)
values ('A definir')
on conflict (vertical) do nothing;

-- Algumas instalações históricas registraram a migration de arquivamento sem
-- a coluna de situação. Mantemos a compatibilidade e garantimos o contrato
-- de território ativo antes de criar o território técnico.
alter table public.territorios_comerciais
  add column if not exists situacao text not null default 'active';

insert into public.territorios_comerciais (codigo, nome, regiao_comercial_id, vertical_negocio_id, situacao)
select 'A_DEFINIR', 'Território a definir', regiao.id, vertical.id, 'active'
from public.regioes_comerciais regiao
join public.verticais_negocio vertical on vertical.vertical = 'A definir'
where regiao.codigo = 'A_DEFINIR'
on conflict (codigo) do update set nome = excluded.nome, situacao = 'active';

-- O vínculo da escola serve somente para recuperar registros legados. A partir
-- daqui o território da oportunidade é a fonte única para visibilidade.
update public.oportunidades oportunidade
set territorio_comercial_id = (
  select relacao.territorio_comercial_id
  from public.vinculos_comerciais_escolas relacao
  where relacao.escola_id = oportunidade.escola_id
    and relacao.inicio_vigencia <= now()
    and (relacao.fim_vigencia is null or relacao.fim_vigencia > now())
  order by relacao.inicio_vigencia desc, relacao.id desc
  limit 1
)
where oportunidade.territorio_comercial_id is null
  and exists (
    select 1
    from public.vinculos_comerciais_escolas relacao
    where relacao.escola_id = oportunidade.escola_id
      and relacao.inicio_vigencia <= now()
      and (relacao.fim_vigencia is null or relacao.fim_vigencia > now())
  );

update public.oportunidades
set territorio_comercial_id = (
  select id from public.territorios_comerciais where codigo = 'A_DEFINIR'
)
where territorio_comercial_id is null;

alter table public.oportunidades
  alter column territorio_comercial_id set not null;

-- Consultores e gerentes regionais precisam ter um território explícito no
-- próprio perfil; os legados sem esse dado entram em revisão controlada.
update public.perfis_usuarios
set territorio_comercial_id = (
  select id from public.territorios_comerciais where codigo = 'A_DEFINIR'
)
where codigo_papel_acesso in ('consultant', 'regional_manager')
  and territorio_comercial_id is null;

create or replace function private.validar_territorio_perfil_oportunidades()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.codigo_papel_acesso in ('consultant', 'regional_manager')
     and new.territorio_comercial_id is null then
    raise exception using errcode = '23514', message = 'Consultor e Gerente Regional precisam ter um território comercial';
  end if;
  return new;
end;
$$;

drop trigger if exists gatilho_perfis_usuarios_territorio_oportunidades on public.perfis_usuarios;
create trigger gatilho_perfis_usuarios_territorio_oportunidades
before update of codigo_papel_acesso, territorio_comercial_id on public.perfis_usuarios
for each row execute function private.validar_territorio_perfil_oportunidades();

-- A migração preserva a trilha de auditoria das atualizações de perfil e
-- converte as referências operacionais mutáveis do papel extinto para
-- Diretoria. Alçadas históricas são append-only: elas continuam registrando o
-- código antigo, mas não participam mais do catálogo operacional de papéis.

do $$
declare
  coluna record;
begin
  for coluna in
    select table_schema, table_name, column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name in (
        select table_name
        from information_schema.tables
        where table_schema = 'public'
          and table_type = 'BASE TABLE'
      )
      and table_name <> 'alcadas_aprovacao'
      and column_name in (
        'codigo_papel_acesso', 'codigo_papel_solicitante', 'codigo_papel_necessario',
        'codigo_papel_autor', 'codigo_papel_aprovador', 'codigo_papel_requerido'
      )
  loop
    execute format('update %I.%I set %I = $1 where %I = $2', coluna.table_schema, coluna.table_name, coluna.column_name, coluna.column_name)
      using 'director', 'national_manager';
  end loop;
end;
$$;

-- A referência de alçadas impede remover o papel extinto, embora os registros
-- sejam históricos e imutáveis. Substituímos a FK por uma validação nas novas
-- inserções: o histórico fica íntegro e nenhum papel fora do catálogo volta a
-- ser cadastrado.
do $$
declare
  restricao record;
begin
  for restricao in
    select chave.conname
    from pg_constraint chave
    where chave.conrelid = 'public.alcadas_aprovacao'::regclass
      and chave.confrelid = 'public.papeis_acesso'::regclass
      and chave.contype = 'f'
  loop
    execute format('alter table public.alcadas_aprovacao drop constraint %I', restricao.conname);
  end loop;
end;
$$;

create or replace function private.validar_papel_alcada_aprovacao()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.papeis_acesso where codigo = new.codigo_papel_acesso
  ) then
    raise exception using errcode = '23503', message = 'Papel de acesso inválido para alçada de aprovação';
  end if;
  return new;
end;
$$;

drop trigger if exists gatilho_validar_papel_alcada_aprovacao on public.alcadas_aprovacao;
create trigger gatilho_validar_papel_alcada_aprovacao
before insert on public.alcadas_aprovacao
for each row execute function private.validar_papel_alcada_aprovacao();

delete from public.papeis_acesso where codigo = 'national_manager';

create or replace function private.proteger_campos_perfil_usuario()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or current_setting('app.gestao_usuarios', true) = 'on' then
    return new;
  end if;
  if (new.codigo_papel_acesso, new.ativo) is distinct from (old.codigo_papel_acesso, old.ativo)
     and not public.possui_papel_acesso(array['admin']) then
    raise exception 'Somente administradores podem alterar papel ou acesso do usuário' using errcode = '42501';
  end if;
  if (
    new.matricula_funcional, new.cargo, new.gerente_id, new.diretor_id,
    new.territorio_comercial_id, new.situacao_comercial, new.arquivado_comercial_em
  ) is distinct from (
    old.matricula_funcional, old.cargo, old.gerente_id, old.diretor_id,
    old.territorio_comercial_id, old.situacao_comercial, old.arquivado_comercial_em
  ) and not public.possui_papel_acesso(array['regional_manager', 'director', 'admin']) then
    raise exception 'O usuário não possui permissão para alterar a estrutura comercial' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.pode_acessar_oportunidade(target_opportunity_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.oportunidades oportunidade
    join public.perfis_usuarios perfil on perfil.id = auth.uid()
    where oportunidade.id = target_opportunity_id
      and perfil.ativo
      and (
        perfil.codigo_papel_acesso in ('director', 'admin')
        or (
          perfil.codigo_papel_acesso = 'regional_manager'
          and perfil.situacao_comercial = 'active'
          and perfil.territorio_comercial_id = oportunidade.territorio_comercial_id
        )
        or (
          perfil.codigo_papel_acesso = 'consultant'
          and perfil.situacao_comercial = 'active'
          and perfil.territorio_comercial_id = oportunidade.territorio_comercial_id
          and oportunidade.consultor_responsavel_id = perfil.id
        )
      )
  );
$$;

create or replace function public.listar_oportunidades_pipeline(
  p_funil text,
  p_etapa text default null,
  p_busca text default null,
  p_consultor_id uuid default null,
  p_territorio_id uuid default null,
  p_limite integer default 10,
  p_cursor_criado_em timestamptz default null,
  p_cursor_id uuid default null
)
returns table(oportunidade jsonb, total_registros bigint)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  limite integer := greatest(1, least(coalesce(p_limite, 10), 101));
  busca text := nullif(btrim(p_busca), '');
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar oportunidades';
  end if;
  if p_funil not in ('prospecting', 'base') then
    raise exception using errcode = '22023', message = 'Funil inválido';
  end if;

  return query
  with filtradas as (
    select
      o.id, o.numero, o.titulo, o.valor, o.probabilidade, o.criado_em, o.atualizado_em,
      o.proxima_reuniao_em, o.previsao_fechamento_em, o.fechado_em, o.tipo_oportunidade,
      funil.codigo as codigo_funil, etapa.codigo as codigo_etapa,
      escola.id as escola_id, escola.nome_escola, escola.site,
      consultor.id as consultor_id, consultor.nome_completo as nome_consultor,
      o.territorio_comercial_id, territorio.codigo as codigo_territorio,
      rede.id as rede_ensino_id, rede.nome as nome_rede,
      count(*) over() as total_registros
    from public.oportunidades o
    join public.funis_comerciais funil on funil.id = o.funil_comercial_id
    join public.etapas_funis etapa on etapa.id = o.etapa_funil_id
    join public.escolas escola on escola.id = o.escola_id
    left join public.perfis_usuarios consultor on consultor.id = o.consultor_responsavel_id
    join public.territorios_comerciais territorio on territorio.id = o.territorio_comercial_id
    left join public.redes_ensino rede on rede.id = escola.rede_ensino_id
    where o.arquivado_em is null
      and funil.codigo = p_funil
      and (p_etapa is null or etapa.codigo = p_etapa)
      and (p_consultor_id is null or o.consultor_responsavel_id = p_consultor_id)
      and (p_territorio_id is null or o.territorio_comercial_id = p_territorio_id)
      and (busca is null or escola.nome_escola ilike '%' || busca || '%' or o.numero ilike '%' || busca || '%' or o.titulo ilike '%' || busca || '%')
      and public.pode_acessar_oportunidade(o.id)
  ), paginadas as (
    select *
    from filtradas
    where p_cursor_criado_em is null
      or criado_em < p_cursor_criado_em
      or (criado_em = p_cursor_criado_em and id < p_cursor_id)
    order by criado_em desc, id desc
    limit limite
  )
  select jsonb_build_object(
    'id', id, 'numero', numero, 'titulo', titulo, 'valor', valor, 'probabilidade', probabilidade,
    'criado_em', criado_em, 'atualizado_em', atualizado_em, 'proxima_reuniao_em', proxima_reuniao_em,
    'previsao_fechamento_em', previsao_fechamento_em, 'fechado_em', fechado_em,
    'tipo_oportunidade', tipo_oportunidade, 'codigo_funil', codigo_funil, 'codigo_etapa', codigo_etapa,
    'escola_id', escola_id, 'nome_escola', nome_escola, 'site', site, 'consultor_id', consultor_id,
    'nome_consultor', nome_consultor, 'territorio_comercial_id', territorio_comercial_id,
    'codigo_territorio', codigo_territorio, 'rede_ensino_id', rede_ensino_id, 'nome_rede', nome_rede,
    'contexto', '{}'::jsonb, 'respostas_mover', '[]'::jsonb, 'produtos_core', '[]'::jsonb
  ), total_registros
  from paginadas;
end;
$$;

notify pgrst, 'reload schema';
commit;
