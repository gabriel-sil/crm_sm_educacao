begin;

-- Corrige um desvio antigo do remoto: o gatilho de metadados já usa esta coluna.
alter table public.escolas
  add column if not exists versao_registro bigint not null default 1;

do $$
declare
  school_count integer;
  assignment_count integer;
begin
  select count(*) into school_count from public.escolas;
  select count(*) into assignment_count from public.vinculos_organizacionais_escolas;

  if exists (
    select 1
    from public.escolas escola
    left join public.vinculos_organizacionais_escolas vinculo
      on vinculo.escola_id = escola.id
    group by escola.id
    having count(vinculo.id) <> 1
  ) then
    raise exception 'A migração exige exatamente um vínculo organizacional por escola.'
      using errcode = '23514';
  end if;

  if school_count <> assignment_count then
    raise exception 'A quantidade de escolas (%) difere da quantidade de vínculos organizacionais (%).',
      school_count, assignment_count using errcode = '23514';
  end if;

  if exists (
    select 1
    from public.vinculos_organizacionais_escolas
    where rede_ensino_id is null
       or fim_vigencia is not null
       or inicio_vigencia > now()
  ) then
    raise exception 'Há vínculo sem rede, histórico ou ainda não vigente; a migração foi interrompida para evitar perda.'
      using errcode = '23514';
  end if;
end;
$$;

alter table public.escolas add column rede_ensino_id uuid;

update public.escolas escola
set rede_ensino_id = vinculo.rede_ensino_id
from public.vinculos_organizacionais_escolas vinculo
where vinculo.escola_id = escola.id;

do $$
begin
  if exists (select 1 from public.escolas where rede_ensino_id is null) then
    raise exception 'Nem todas as escolas receberam uma rede de ensino.' using errcode = '23514';
  end if;
end;
$$;

alter table public.escolas
  alter column rede_ensino_id set not null,
  add constraint chave_estrangeira_escolas_rede_ensino_id
    foreign key (rede_ensino_id) references public.redes_ensino(id);

create index indice_escolas_rede_ensino_id
  on public.escolas (rede_ensino_id);

drop view public.v_detalhes_oportunidades;
drop view public.v_cartoes_funil;
drop view public.v_visao_360_escolas;

update public.perguntas_mover
set texto_pergunta = case codigo
  when 'map_04' then 'A escola é independente ou faz parte de uma rede ou grupo educacional com outras unidades?'
  when 'obstacle_05' then 'Existe pressão da rede ou do comitê para reduzir custo ou melhorar resultado pedagógico este ano?'
  when 'validation_05' then 'Como esse resultado ajudaria você a reportar para a rede ou para o comitê?'
  when 'event_02' then 'Existe uma reunião da rede ou do comitê já marcada onde essa decisão precisa ser aprovada?'
  when 'event_reconfirmation_05' then 'Qual é a política da escola ou da rede para aprovar contratos acima de um determinado valor?'
  else texto_pergunta
end
where codigo in ('map_04', 'obstacle_05', 'validation_05', 'event_02', 'event_reconfirmation_05');

update public.contextos_oportunidades
set observacoes = replace(observacoes, 'mantenedora', 'rede')
where observacoes ilike '%mantenedor%';

delete from auditoria.alteracoes_registros
where (nome_schema = 'public' and nome_tabela in (
  'maintainers',
  'mantenedoras',
  'school_organization_assignments',
  'vinculos_organizacionais_escolas'
))
or coalesce(valores_anteriores::text, '') ilike '%mantenedor%'
or coalesce(valores_novos::text, '') ilike '%mantenedor%';

drop table public.vinculos_organizacionais_escolas;
drop function private.validar_vinculo_organizacional_escola();
drop table public.mantenedoras;

create view public.v_cartoes_funil
with (security_invoker = true)
as
select
  oportunidade.id,
  oportunidade.numero,
  oportunidade.titulo,
  oportunidade.descricao,
  oportunidade.valor,
  oportunidade.probabilidade,
  oportunidade.proxima_reuniao_em,
  oportunidade.previsao_fechamento_em,
  oportunidade.fechado_em,
  oportunidade.convertido_em,
  oportunidade.criado_em,
  oportunidade.atualizado_em,
  oportunidade.tipo_oportunidade,
  oportunidade.oportunidade_origem_id,
  funil.codigo as codigo_funil,
  funil.nome as nome_funil,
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
  rede.nome as nome_rede
from public.oportunidades oportunidade
join public.funis_comerciais funil on funil.id = oportunidade.funil_comercial_id
join public.etapas_funis etapa on etapa.id = oportunidade.etapa_funil_id
join public.escolas escola on escola.id = oportunidade.escola_id
join public.perfis_usuarios consultor on consultor.id = oportunidade.consultor_responsavel_id
left join public.vinculos_comerciais_escolas vinculo_comercial
  on vinculo_comercial.escola_id = escola.id
 and vinculo_comercial.inicio_vigencia <= now()
 and (vinculo_comercial.fim_vigencia is null or vinculo_comercial.fim_vigencia > now())
left join public.territorios_comerciais territorio
  on territorio.id = vinculo_comercial.territorio_comercial_id
join public.redes_ensino rede on rede.id = escola.rede_ensino_id
where oportunidade.arquivado_em is null;

create view public.v_visao_360_escolas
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
join public.redes_ensino rede on rede.id = escola.rede_ensino_id
left join public.perfis_comerciais_escolas perfil_comercial
  on perfil_comercial.escola_id = escola.id
where escola.arquivado_em is null;

create view public.v_detalhes_oportunidades
with (security_invoker = true)
as
select
  cartao.*,
  to_jsonb(contexto) - 'oportunidade_id' as contexto,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'question_code', pergunta.codigo,
        'category', pergunta.categoria,
        'question', pergunta.texto_pergunta,
        'answer', resposta.texto_resposta,
        'answer_version', resposta.versao_resposta,
        'updated_at', resposta.atualizado_em
      )
      order by pergunta.categoria, pergunta.ordem_exibicao
    )
    from public.respostas_mover resposta
    join public.perguntas_mover pergunta on pergunta.id = resposta.pergunta_id
    where resposta.oportunidade_id = cartao.id
  ), '[]'::jsonb) as respostas_mover,
  coalesce((
    select jsonb_agg(to_jsonb(produto) order by produto.nome_segmento, produto.serie)
    from public.v_produtos_oportunidades produto
    where produto.oportunidade_id = cartao.id
  ), '[]'::jsonb) as produtos_core,
  (
    select count(*)::integer
    from public.simulacoes simulacao
    where simulacao.oportunidade_id = cartao.id and simulacao.arquivado_em is null
  ) as quantidade_simulacoes,
  (
    select count(*)::integer
    from public.propostas proposta
    where proposta.oportunidade_id = cartao.id
  ) as quantidade_propostas
from public.v_cartoes_funil cartao
left join public.contextos_oportunidades contexto on contexto.oportunidade_id = cartao.id;

grant select on public.v_cartoes_funil, public.v_visao_360_escolas,
  public.v_detalhes_oportunidades to authenticated;

notify pgrst, 'reload schema';

commit;
