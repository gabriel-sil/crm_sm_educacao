-- As versões remotas das migrations anteriores não continham estas views
-- usadas pelo bootstrap do CRM. Recriar as views é não destrutivo e restaura
-- o contrato de leitura exposto pelo PostgREST.
alter table public.escolas
  add column if not exists codigo_escola text,
  add column if not exists razao_social text,
  add column if not exists nome_fantasia text,
  add column if not exists porte text,
  add column if not exists situacao_cadastro text not null default 'included',
  add column if not exists arquivado_em timestamptz;

alter table public.escolas disable trigger gatilho_escolas_atualizar_metadados;

update public.escolas
set codigo_escola = coalesce(nullif(codigo_escola, ''), id::text),
    razao_social = coalesce(nullif(razao_social, ''), nome_escola),
    nome_fantasia = coalesce(nullif(nome_fantasia, ''), nome_escola),
    situacao_cadastro = coalesce(situacao_cadastro, 'included');

alter table public.escolas enable trigger gatilho_escolas_atualizar_metadados;

alter table public.escolas
  alter column codigo_escola set not null,
  alter column razao_social set not null,
  alter column nome_fantasia set not null,
  alter column situacao_cadastro set not null;

alter table public.enderecos_escolas
  add column if not exists tipo_endereco text not null default 'primary';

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
  ps.codigo as codigo_etapa,
  ps.nome as nome_etapa,
  ps.cor as cor_etapa,
  ps.ordem_exibicao as ordem_etapa,
  s.id as escola_id,
  s.codigo_escola,
  s.nome_escola,
  s.cnpj,
  s.site,
  c.id as consultor_id,
  c.nome_completo as nome_consultor,
  c.email as email_consultor,
  t.id as territorio_comercial_id,
  t.codigo as codigo_territorio,
  t.nome as nome_territorio,
  n.id as rede_ensino_id,
  n.codigo as codigo_rede,
  n.nome as nome_rede,
  m.id as mantenedora_id,
  m.codigo as codigo_mantenedora,
  m.nome as nome_mantenedora
from public.oportunidades o
join public.funis_comerciais p on p.id = o.funil_comercial_id
join public.etapas_funis ps on ps.id = o.etapa_funil_id
join public.escolas s on s.id = o.escola_id
join public.consultores c on c.id = o.consultor_responsavel_id
left join public.vinculos_comerciais_escolas sales
  on sales.escola_id = s.id
 and sales.inicio_vigencia <= now()
 and (sales.fim_vigencia is null or sales.fim_vigencia > now())
left join public.territorios_comerciais t on t.id = sales.territorio_comercial_id
left join public.vinculos_organizacionais_escolas org
  on org.escola_id = s.id
 and org.inicio_vigencia <= now()
 and (org.fim_vigencia is null or org.fim_vigencia > now())
left join public.redes_ensino n on n.id = org.rede_ensino_id
left join public.mantenedoras m on m.id = org.mantenedora_id
where o.arquivado_em is null;

create or replace view public.v_visao_360_escolas
with (security_invoker = true)
as
select
  s.id,
  s.codigo_escola,
  s.nome_escola,
  s.razao_social,
  s.nome_fantasia,
  s.cnpj,
  s.codigo_sic,
  s.codigo_mec,
  s.segmento,
  s.porte,
  s.site,
  s.situacao_cadastro,
  to_jsonb(cp) - 'escola_id' as perfil_comercial,
  (
    select to_jsonb(a) - 'escola_id'
    from public.enderecos_escolas a
    where a.escola_id = s.id and a.tipo_endereco = 'primary'
    order by a.criado_em desc
    limit 1
  ) as endereco_principal,
  (
    select jsonb_build_object(
      'network', to_jsonb(n),
      'maintainer', to_jsonb(m),
      'valid_from', org.inicio_vigencia
    )
    from public.vinculos_organizacionais_escolas org
    left join public.redes_ensino n on n.id = org.rede_ensino_id
    left join public.mantenedoras m on m.id = org.mantenedora_id
    where org.escola_id = s.id
      and org.inicio_vigencia <= now()
      and (org.fim_vigencia is null or org.fim_vigencia > now())
    order by org.inicio_vigencia desc
    limit 1
  ) as organizacao,
  (
    select jsonb_build_object(
      'consultant', to_jsonb(c),
      'territory', to_jsonb(t),
      'valid_from', sales.inicio_vigencia
    )
    from public.vinculos_comerciais_escolas sales
    join public.consultores c on c.id = sales.consultor_id
    join public.territorios_comerciais t on t.id = sales.territorio_comercial_id
    where sales.escola_id = s.id
      and sales.inicio_vigencia <= now()
      and (sales.fim_vigencia is null or sales.fim_vigencia > now())
    order by sales.inicio_vigencia desc
    limit 1
  ) as vinculo_comercial,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'academic_year', enrollment.ano_letivo,
        'segment_code', segmento.codigo,
        'segment_name', segmento.nome,
        'grade', enrollment.serie,
        'student_count', enrollment.quantidade_alunos,
        'measured_at', enrollment.medido_em
      )
      order by enrollment.ano_letivo desc, segmento.ordem_exibicao, enrollment.serie
    )
    from public.historico_matriculas_escolas enrollment
    join public.segmentos_ensino segmento on segmento.id = enrollment.segmento_ensino_id
    where enrollment.escola_id = s.id
  ), '[]'::jsonb) as matriculas,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'contact', to_jsonb(contact),
        'relationship_role', relation.papel_relacionamento,
        'is_primary', relation.principal
      )
      order by relation.principal desc, contact.nome_completo
    )
    from public.vinculos_escolas_contatos relation
    join public.contatos contact on contact.id = relation.contato_id
    where relation.escola_id = s.id
      and relation.inicio_vigencia <= now()
      and (relation.fim_vigencia is null or relation.fim_vigencia > now())
  ), '[]'::jsonb) as contatos,
  (
    select count(*)::integer
    from public.oportunidades o
    where o.escola_id = s.id and o.arquivado_em is null
  ) as quantidade_oportunidades,
  s.criado_em,
  s.atualizado_em
from public.escolas s
left join public.perfis_comerciais_escolas cp on cp.escola_id = s.id
where s.arquivado_em is null;

create or replace view public.v_detalhes_oportunidades
with (security_invoker = true)
as
select
  card.*,
  to_jsonb(contexto) - 'oportunidade_id' as contexto,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'question_code', question.codigo,
        'category', question.categoria,
        'question', question.texto_pergunta,
        'answer', answer.texto_resposta,
        'answer_version', answer.versao_resposta,
        'updated_at', answer.atualizado_em
      )
      order by question.categoria, question.ordem_exibicao
    )
    from public.respostas_mover answer
    join public.perguntas_mover question on question.id = answer.pergunta_id
    where answer.oportunidade_id = card.id
  ), '[]'::jsonb) as respostas_mover,
  coalesce((
    select jsonb_agg(to_jsonb(product) order by product.nome_segmento, product.serie)
    from public.v_produtos_oportunidades product
    where product.oportunidade_id = card.id
  ), '[]'::jsonb) as produtos_core,
  (
    select count(*)::integer
    from public.simulacoes simulation
    where simulation.oportunidade_id = card.id and simulation.arquivado_em is null
  ) as quantidade_simulacoes,
  (
    select count(*)::integer
    from public.propostas proposal
    where proposal.oportunidade_id = card.id
  ) as quantidade_propostas
from public.v_cartoes_funil card
left join public.contextos_oportunidades contexto on contexto.oportunidade_id = card.id;

notify pgrst, 'reload schema';
