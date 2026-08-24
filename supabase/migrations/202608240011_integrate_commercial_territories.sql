begin;

-- A visão mantém o mesmo contrato consumido pelo CRM, mas deixa de depender
-- do registro completo de territorios_comerciais. Assim, as colunas de ciclo
-- de vida podem ser removidas sem invalidar a visão.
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
  jsonb_build_object('network', to_jsonb(rede)) as organizacao,
  (
    select jsonb_build_object(
      'consultant', to_jsonb(consultor),
      'territory', jsonb_build_object(
        'id', territorio.id,
        'codigo', territorio.codigo,
        'nome', territorio.nome,
        'regiao_comercial_id', territorio.regiao_comercial_id,
        'vertical_negocio_id', territorio.vertical_negocio_id,
        'criado_em', territorio.criado_em,
        'atualizado_em', territorio.atualizado_em,
        'criado_por', territorio.criado_por,
        'atualizado_por', territorio.atualizado_por,
        'versao_registro', territorio.versao_registro
      ),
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
        'contact', to_jsonb(contato) - array[
          'escola_id', 'papel_relacionamento', 'principal', 'inicio_vigencia', 'fim_vigencia'
        ],
        'relationship_role', contato.papel_relacionamento,
        'is_primary', contato.principal,
        'valid_from', contato.inicio_vigencia,
        'valid_to', contato.fim_vigencia
      )
      order by contato.principal desc, contato.nome_completo
    )
    from public.contatos contato
    where contato.escola_id = escola.id
      and contato.arquivado_em is null
      and contato.inicio_vigencia <= now()
      and (contato.fim_vigencia is null or contato.fim_vigencia > now())
  ), '[]'::jsonb) as contatos,
  (
    select count(*)::integer
    from public.oportunidades oportunidade
    where oportunidade.escola_id = escola.id and oportunidade.arquivado_em is null
  ) as quantidade_oportunidades,
  escola.criado_em,
  escola.atualizado_em
from public.escolas escola
join public.redes_ensino rede on rede.id = escola.rede_ensino_id
left join public.perfis_comerciais_escolas perfil_comercial
  on perfil_comercial.escola_id = escola.id
where escola.arquivado_em is null;

create or replace function public.definir_vinculo_comercial_escola(
  p_escola_id uuid,
  p_territorio_comercial_id uuid,
  p_consultor_id uuid,
  p_motivo text default 'Atualização pelo CRM'
)
returns public.vinculos_comerciais_escolas
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  vinculo_atual public.vinculos_comerciais_escolas%rowtype;
  vinculo_novo public.vinculos_comerciais_escolas%rowtype;
  instante timestamptz := clock_timestamp();
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil sem acesso para alterar o vínculo comercial da escola';
  end if;

  if not public.pode_acessar_escola(p_escola_id)
     and not public.possui_papel_acesso(array['regional_manager', 'national_manager', 'director', 'admin']) then
    raise exception using errcode = '42501', message = 'Sem acesso à escola informada';
  end if;

  if not exists (
    select 1
    from public.territorios_comerciais territorio
    where territorio.id = p_territorio_comercial_id
  ) then
    raise exception using errcode = '23503', message = 'Território comercial inválido';
  end if;

  if not exists (
    select 1 from public.perfis_usuarios perfil
    where perfil.id = p_consultor_id
      and perfil.ativo
      and perfil.situacao_comercial = 'active'
      and perfil.matricula_funcional is not null
  ) then
    raise exception using errcode = '23503', message = 'Consultor inválido ou inativo';
  end if;

  select vinculo.*
  into vinculo_atual
  from public.vinculos_comerciais_escolas vinculo
  where vinculo.escola_id = p_escola_id
    and vinculo.fim_vigencia is null
  order by vinculo.inicio_vigencia desc
  limit 1
  for update;

  if found
     and vinculo_atual.territorio_comercial_id = p_territorio_comercial_id
     and vinculo_atual.consultor_id = p_consultor_id then
    return vinculo_atual;
  end if;

  if vinculo_atual.id is not null then
    instante := greatest(instante, vinculo_atual.inicio_vigencia + interval '1 microsecond');
    update public.vinculos_comerciais_escolas
    set fim_vigencia = instante,
        motivo = coalesce(nullif(btrim(p_motivo), ''), motivo)
    where id = vinculo_atual.id;
  end if;

  insert into public.vinculos_comerciais_escolas (
    escola_id,
    territorio_comercial_id,
    consultor_id,
    inicio_vigencia,
    motivo,
    origem,
    criado_por
  ) values (
    p_escola_id,
    p_territorio_comercial_id,
    p_consultor_id,
    instante,
    coalesce(nullif(btrim(p_motivo), ''), 'Atualização pelo CRM'),
    'crm',
    auth.uid()
  )
  returning * into vinculo_novo;

  return vinculo_novo;
end;
$$;

grant execute on function public.definir_vinculo_comercial_escola(uuid, uuid, uuid, text) to authenticated;

drop index if exists public.indice_territorios_comerciais_ativos;

alter table public.territorios_comerciais
  drop column if exists situacao,
  drop column if exists arquivado_em;

notify pgrst, 'reload schema';

commit;
