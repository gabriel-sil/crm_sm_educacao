begin;

-- Fase 2 (contract): troca todas as referências externas pelos UUIDs de
-- perfis_usuarios e só remove o modelo legado quando nenhuma dependência resta.
do $$
begin
  if exists (
    select 1
    from public.oportunidades o
    left join public.perfis_usuarios p on p.consultor_legado_id = o.consultor_responsavel_id
    where p.id is null
  ) then
    raise exception 'Há oportunidades cujo consultor legado não pode ser convertido';
  end if;

  if exists (
    select 1
    from public.vinculos_comerciais_escolas v
    left join public.perfis_usuarios p on p.consultor_legado_id = v.consultor_id
    where p.id is null
  ) then
    raise exception 'Há vínculos de escolas cujo consultor legado não pode ser convertido';
  end if;
end;
$$;

do $$
declare
  item record;
begin
  for item in
    select c.conname, c.conrelid::regclass as tabela
    from pg_constraint c
    where c.contype = 'f'
      and c.confrelid = 'public.consultores'::regclass
      and c.conrelid in (
        'public.oportunidades'::regclass,
        'public.vinculos_comerciais_escolas'::regclass
      )
  loop
    execute format('alter table %s drop constraint %I', item.tabela, item.conname);
  end loop;
end;
$$;

update public.oportunidades o
set consultor_responsavel_id = p.id
from public.perfis_usuarios p
where p.consultor_legado_id = o.consultor_responsavel_id;

update public.vinculos_comerciais_escolas v
set consultor_id = p.id
from public.perfis_usuarios p
where p.consultor_legado_id = v.consultor_id;

alter table public.oportunidades
  add constraint chave_estrangeira_oportunidades_consultor_responsavel_id
  foreign key (consultor_responsavel_id) references public.perfis_usuarios(id);

alter table public.vinculos_comerciais_escolas
  add constraint chave_estrangeira_vinculos_comerciais_escolas_consultor_id
  foreign key (consultor_id) references public.perfis_usuarios(id);

create or replace function public.perfil_usuario_ativo()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((
    select p.ativo
    from public.perfis_usuarios p
    where p.id = auth.uid()
  ), false);
$$;

create or replace function public.possui_papel_acesso(required_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.perfis_usuarios p
    where p.id = auth.uid()
      and p.ativo
      and p.codigo_papel_acesso = any(required_roles)
  );
$$;

create or replace function public.obter_consultor_atual_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.id
  from public.perfis_usuarios p
  where p.id = auth.uid()
    and p.ativo
    and p.matricula_funcional is not null
    and p.situacao_comercial = 'active'
  limit 1;
$$;

create or replace function public.pode_acessar_escola(target_school_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  actor_profile_id uuid := public.obter_consultor_atual_id();
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    return false;
  end if;

  if public.possui_papel_acesso(array['national_manager', 'director', 'admin']) then
    return true;
  end if;

  if exists (
    select 1 from public.escolas s
    where s.id = target_school_id and s.criado_por = auth.uid()
  ) then
    return true;
  end if;

  if actor_profile_id is null then
    return false;
  end if;

  if exists (
    with recursive equipe as (
      select actor_profile_id as id
      union
      select p.id
      from public.perfis_usuarios p
      join equipe e on p.gerente_id = e.id
      where p.ativo and p.situacao_comercial = 'active'
    )
    select 1
    from public.vinculos_comerciais_escolas v
    join equipe e on e.id = v.consultor_id
    where v.escola_id = target_school_id
      and v.inicio_vigencia <= current_date
      and (v.fim_vigencia is null or v.fim_vigencia >= current_date)
  ) then
    return true;
  end if;

  if public.possui_papel_acesso(array['regional_manager']) and exists (
    select 1
    from public.perfis_usuarios gestor
    join public.territorios_comerciais territorio_gestor
      on territorio_gestor.id = gestor.territorio_comercial_id
    join public.vinculos_comerciais_escolas vinculo_escola
      on vinculo_escola.escola_id = target_school_id
     and vinculo_escola.inicio_vigencia <= current_date
     and (vinculo_escola.fim_vigencia is null or vinculo_escola.fim_vigencia >= current_date)
    join public.territorios_comerciais territorio_escola
      on territorio_escola.id = vinculo_escola.territorio_comercial_id
     and territorio_escola.regiao_comercial_id = territorio_gestor.regiao_comercial_id
    where gestor.id = actor_profile_id
  ) then
    return true;
  end if;

  return false;
end;
$$;

create or replace function public.decidir_aprovacao(
  p_approval_request_id uuid,
  p_decision text,
  p_comment text default null
)
returns public.solicitacoes_aprovacao
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  request_row public.solicitacoes_aprovacao%rowtype;
  required_rank integer;
  actor_rank integer;
begin
  if p_decision not in ('approved', 'rejected') then
    raise exception 'A decisão deve ser approved ou rejected' using errcode = '22023';
  end if;

  select * into request_row
  from public.solicitacoes_aprovacao
  where id = p_approval_request_id
  for update;

  if not found or not public.pode_acessar_oportunidade(request_row.oportunidade_id) then
    raise exception 'Solicitação não encontrada ou sem acesso' using errcode = '42501';
  end if;

  if request_row.situacao <> 'pending' then
    raise exception 'Esta solicitação já foi decidida' using errcode = '23514';
  end if;

  select nivel_hierarquia into required_rank
  from public.papeis_acesso where codigo = request_row.codigo_papel_necessario;

  select r.nivel_hierarquia into actor_rank
  from public.perfis_usuarios p
  join public.papeis_acesso r on r.codigo = p.codigo_papel_acesso
  where p.id = auth.uid() and p.ativo;

  if coalesce(actor_rank, 0) < required_rank then
    raise exception 'O perfil atual não possui a alçada necessária'
      using errcode = '42501';
  end if;

  update public.solicitacoes_aprovacao
  set situacao = p_decision,
      decidido_por = auth.uid(),
      decidido_em = now(),
      atualizado_por = auth.uid()
  where id = p_approval_request_id
  returning * into request_row;

  insert into public.historico_aprovacoes (
    solicitacao_aprovacao_id, tipo_evento, perfil_autor_id, texto_evento
  ) values (
    request_row.id,
    case when p_decision = 'approved' then 'approved' else 'rejected' end,
    auth.uid(),
    nullif(trim(p_comment), '')
  );

  update public.simulacoes s
  set situacao = case when p_decision = 'approved' then 'approved' else 'rejected' end,
      atualizado_por = auth.uid()
  from public.revisoes_simulacoes r
  where r.id = request_row.revisao_simulacao_id
    and s.id = r.simulacao_id;

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'approval',
    request_row.id,
    'approval.' || p_decision,
    jsonb_build_object(
      'approval_request_id', request_row.id,
      'opportunity_id', request_row.oportunidade_id,
      'decision', p_decision,
      'decided_at', request_row.decidido_em
    )
  );

  return request_row;
end;
$$;

alter table public.perfis_usuarios drop column consultor_legado_id;

create or replace view public.v_cartoes_funil
with (security_invoker = true)
as
select
  o.id,
  o.numero,
  o.titulo,
  o.descricao,
  o.valor,
  o.probabilidade,
  o.proxima_reuniao_em,
  o.previsao_fechamento_em,
  o.fechado_em,
  o.convertido_em,
  o.criado_em,
  o.atualizado_em,
  o.tipo_oportunidade,
  o.oportunidade_origem_id,
  p.codigo as codigo_funil,
  p.nome as nome_funil,
  etapa.codigo as codigo_etapa,
  etapa.nome as nome_etapa,
  etapa.cor as cor_etapa,
  etapa.ordem_exibicao as ordem_etapa,
  escola.id as escola_id,
  escola.codigo_escola,
  escola.nome_escola,
  escola.cnpj,
  escola.site,
  consultor.id as consultor_id,
  consultor.nome_completo as nome_consultor,
  consultor.email_corporativo as email_consultor,
  territorio.id as territorio_comercial_id,
  territorio.codigo as codigo_territorio,
  territorio.nome as nome_territorio,
  rede.id as rede_ensino_id,
  rede.codigo as codigo_rede,
  rede.nome as nome_rede,
  mantenedora.id as mantenedora_id,
  mantenedora.codigo as codigo_mantenedora,
  mantenedora.nome as nome_mantenedora
from public.oportunidades o
join public.funis_comerciais p on p.id = o.funil_comercial_id
join public.etapas_funis etapa on etapa.id = o.etapa_funil_id
join public.escolas escola on escola.id = o.escola_id
join public.perfis_usuarios consultor on consultor.id = o.consultor_responsavel_id
left join public.vinculos_comerciais_escolas vinculo_comercial
  on vinculo_comercial.escola_id = escola.id
 and vinculo_comercial.inicio_vigencia <= now()
 and (vinculo_comercial.fim_vigencia is null or vinculo_comercial.fim_vigencia > now())
left join public.territorios_comerciais territorio
  on territorio.id = vinculo_comercial.territorio_comercial_id
left join public.vinculos_organizacionais_escolas vinculo_organizacional
  on vinculo_organizacional.escola_id = escola.id
 and vinculo_organizacional.inicio_vigencia <= now()
 and (vinculo_organizacional.fim_vigencia is null or vinculo_organizacional.fim_vigencia > now())
left join public.redes_ensino rede on rede.id = vinculo_organizacional.rede_ensino_id
left join public.mantenedoras mantenedora on mantenedora.id = vinculo_organizacional.mantenedora_id
where o.arquivado_em is null;

create or replace view public.v_visao_360_escolas
with (security_invoker = true)
as
select
  escola.id,
  escola.codigo_escola,
  escola.nome_escola,
  escola.razao_social,
  escola.nome_fantasia,
  escola.cnpj,
  escola.codigo_sic,
  escola.codigo_mec,
  escola.segmento,
  escola.porte,
  escola.site,
  escola.situacao_cadastro,
  to_jsonb(perfil_comercial) - 'escola_id' as perfil_comercial,
  (
    select to_jsonb(endereco) - 'escola_id'
    from public.enderecos_escolas endereco
    where endereco.escola_id = escola.id and endereco.tipo_endereco = 'primary'
    order by endereco.criado_em desc
    limit 1
  ) as endereco_principal,
  (
    select jsonb_build_object(
      'network', to_jsonb(rede),
      'maintainer', to_jsonb(mantenedora),
      'valid_from', vinculo.inicio_vigencia
    )
    from public.vinculos_organizacionais_escolas vinculo
    left join public.redes_ensino rede on rede.id = vinculo.rede_ensino_id
    left join public.mantenedoras mantenedora on mantenedora.id = vinculo.mantenedora_id
    where vinculo.escola_id = escola.id
      and vinculo.inicio_vigencia <= now()
      and (vinculo.fim_vigencia is null or vinculo.fim_vigencia > now())
    order by vinculo.inicio_vigencia desc
    limit 1
  ) as organizacao,
  (
    select jsonb_build_object(
      'consultant', to_jsonb(consultor),
      'territory', to_jsonb(territorio),
      'valid_from', vinculo.inicio_vigencia
    )
    from public.vinculos_comerciais_escolas vinculo
    join public.perfis_usuarios consultor on consultor.id = vinculo.consultor_id
    join public.territorios_comerciais territorio
      on territorio.id = vinculo.territorio_comercial_id
    where vinculo.escola_id = escola.id
      and vinculo.inicio_vigencia <= now()
      and (vinculo.fim_vigencia is null or vinculo.fim_vigencia > now())
    order by vinculo.inicio_vigencia desc
    limit 1
  ) as vinculo_comercial,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'academic_year', matricula.ano_letivo,
        'segment_code', segmento.codigo,
        'segment_name', segmento.nome,
        'grade', matricula.serie,
        'student_count', matricula.quantidade_alunos,
        'measured_at', matricula.medido_em
      )
      order by matricula.ano_letivo desc, segmento.ordem_exibicao, matricula.serie
    )
    from public.historico_matriculas_escolas matricula
    join public.segmentos_ensino segmento on segmento.id = matricula.segmento_ensino_id
    where matricula.escola_id = escola.id
  ), '[]'::jsonb) as matriculas,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'contact', to_jsonb(contato),
        'relationship_role', relacao.papel_relacionamento,
        'is_primary', relacao.principal
      )
      order by relacao.principal desc, contato.nome_completo
    )
    from public.vinculos_escolas_contatos relacao
    join public.contatos contato on contato.id = relacao.contato_id
    where relacao.escola_id = escola.id
      and relacao.inicio_vigencia <= now()
      and (relacao.fim_vigencia is null or relacao.fim_vigencia > now())
  ), '[]'::jsonb) as contatos,
  (
    select count(*)::integer
    from public.oportunidades oportunidade
    where oportunidade.escola_id = escola.id and oportunidade.arquivado_em is null
  ) as quantidade_oportunidades,
  escola.criado_em,
  escola.atualizado_em
from public.escolas escola
left join public.perfis_comerciais_escolas perfil_comercial
  on perfil_comercial.escola_id = escola.id
where escola.arquivado_em is null;

-- O próprio perfil inativo continua legível para que a aplicação possa mostrar
-- a mensagem correta. Todas as demais tabelas recebem uma política restritiva.
do $$
declare
  item record;
begin
  for item in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'perfis_usuarios'
  loop
    execute format('drop policy %I on public.perfis_usuarios', item.policyname);
  end loop;
end;
$$;

create policy politica_perfis_usuarios_leitura
on public.perfis_usuarios
for select to authenticated
using (id = auth.uid() or public.perfil_usuario_ativo());

create policy politica_perfis_usuarios_atualizacao
on public.perfis_usuarios
for update to authenticated
using (
  public.perfil_usuario_ativo()
  and (
    id = auth.uid()
    or public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin'])
  )
)
with check (
  public.perfil_usuario_ativo()
  and (
    id = auth.uid()
    or public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin'])
  )
);

do $$
declare
  item record;
  policy_name text;
begin
  for item in
    select tablename
    from pg_tables
    where schemaname = 'public'
      and rowsecurity
      and tablename <> 'perfis_usuarios'
  loop
    policy_name := left('politica_' || item.tablename || '_perfil_ativo_', 54)
      || left(md5(item.tablename || '_perfil_ativo'), 8);
    execute format('drop policy if exists %I on public.%I', policy_name, item.tablename);
    execute format(
      'create policy %I on public.%I as restrictive for all to authenticated using (public.perfil_usuario_ativo()) with check (public.perfil_usuario_ativo())',
      policy_name,
      item.tablename
    );
  end loop;
end;
$$;

revoke all on function public.perfil_usuario_ativo() from public;
grant execute on function public.perfil_usuario_ativo() to authenticated, service_role;
grant execute on function public.possui_papel_acesso(text[]) to authenticated, service_role;
grant execute on function public.obter_consultor_atual_id() to authenticated, service_role;

drop table public.vinculos_consultores_territorios;
drop table public.vinculos_perfis_papeis;
drop table public.consultores;

notify pgrst, 'reload schema';
commit;
