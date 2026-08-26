begin;

-- Mantém respostas MOVER, validação e transição de fase na mesma transação.
create or replace function public.transicionar_oportunidade(
  p_opportunity_id uuid,
  p_to_stage_code text,
  p_mover_answers jsonb default '{}'::jsonb,
  p_reason text default null
)
returns public.oportunidades
language plpgsql
security definer
set search_path = public, integracao, pg_temp
as $$
declare
  opportunity_row public.oportunidades%rowtype;
  pipeline_code text;
  from_stage public.etapas_funis%rowtype;
  to_stage public.etapas_funis%rowtype;
  transition_rule public.regras_transicao_etapas%rowtype;
  required_categories text[];
  result_row public.oportunidades%rowtype;
begin
  if not public.pode_acessar_oportunidade(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  select o.* into opportunity_row
  from public.oportunidades o
  where o.id = p_opportunity_id
  for update;

  if not found then
    raise exception 'Oportunidade não encontrada' using errcode = 'P0002';
  end if;

  select p.codigo into pipeline_code
  from public.funis_comerciais p
  where p.id = opportunity_row.funil_comercial_id;

  select * into from_stage
  from public.etapas_funis
  where id = opportunity_row.etapa_funil_id;

  select * into to_stage
  from public.etapas_funis
  where funil_comercial_id = opportunity_row.funil_comercial_id
    and codigo = p_to_stage_code
    and situacao = 'active';

  if not found then
    raise exception 'Etapa de destino inválida para este funil' using errcode = '23514';
  end if;

  if to_stage.id = from_stage.id then
    return opportunity_row;
  end if;

  if pipeline_code = 'prospecting'
     and to_stage.ordem_exibicao > from_stage.ordem_exibicao
     and to_stage.ordem_exibicao <> from_stage.ordem_exibicao + 10 then
    raise exception 'Na Prospecção só é permitido avançar uma etapa por vez'
      using errcode = '23514';
  end if;

  select * into transition_rule
  from public.regras_transicao_etapas
  where funil_comercial_id = opportunity_row.funil_comercial_id
    and etapa_origem_id = from_stage.id
    and etapa_destino_id = to_stage.id;

  if to_stage.ordem_exibicao > from_stage.ordem_exibicao and transition_rule.id is null then
    raise exception 'Transição não configurada para este funil' using errcode = '23514';
  end if;

  if transition_rule.exige_matriz_core and not exists (
    select 1
    from public.versoes_matriz_core v
    join public.linhas_matriz_core r on r.versao_matriz_id = v.id
    where v.oportunidade_id = p_opportunity_id
      and v.atual
      and r.produto_core_id is not null
  ) then
    raise exception 'A Matriz de Core precisa estar preenchida antes desta etapa'
      using errcode = '23514';
  end if;

  if transition_rule.exige_simulacao and not exists (
    select 1
    from public.simulacoes s
    join public.revisoes_simulacoes r on r.simulacao_id = s.id
    where s.oportunidade_id = p_opportunity_id
      and s.arquivado_em is null
  ) then
    raise exception 'É necessário salvar uma simulação antes desta etapa'
      using errcode = '23514';
  end if;

  if transition_rule.exige_aprovacao_completa and not exists (
    select 1
    from public.simulacoes s
    join public.revisoes_simulacoes r
      on r.simulacao_id = s.id
     and r.numero_revisao = s.revisao_atual
    left join public.solicitacoes_aprovacao a
      on a.revisao_simulacao_id = r.id
     and a.situacao = 'approved'
    where s.oportunidade_id = p_opportunity_id
      and s.arquivado_em is null
      and (not r.aprovacao_necessaria or a.id is not null)
  ) then
    raise exception 'A simulação precisa estar integralmente aprovada antes desta etapa'
      using errcode = '23514';
  end if;

  select array_agg(categoria order by ordem_exibicao)
  into required_categories
  from public.categorias_mover_regras_transicao
  where regra_transicao_id = transition_rule.id;

  if coalesce(jsonb_typeof(p_mover_answers), 'object') <> 'object' then
    raise exception 'As respostas MOVER devem ser enviadas como objeto JSON'
      using errcode = '22023';
  end if;

  perform public.salvar_respostas_mover(p_opportunity_id, p_mover_answers, gen_random_uuid());

  if coalesce(cardinality(required_categories), 0) > 0 and exists (
    select 1
    from public.perguntas_mover q
    join public.versoes_questionarios_mover qs on qs.id = q.versao_questionario_id
    where qs.encerrado_em is null
      and q.categoria = any(required_categories)
      and q.obrigatorio
      and not exists (
        select 1
        from public.respostas_mover a
        where a.oportunidade_id = p_opportunity_id
          and a.pergunta_id = q.id
          and length(trim(a.texto_resposta)) > 0
      )
  ) then
    raise exception 'Todas as respostas MOVER exigidas para a transição devem ser preenchidas'
      using errcode = '23514';
  end if;

  perform set_config('app.workflow_transition', 'allowed', true);

  update public.oportunidades
  set etapa_funil_id = to_stage.id,
      probabilidade = case to_stage.codigo
        when 'proposta' then 0.10
        when 'negociacao' then 0.25
        when 'contrato' then 0.45
        when 'ganho' then 0.65
        when 'perdido' then 0.80
        when 'aguardando_assinatura' then 0.90
        when 'contrato_assinado' then 1.00
        when 'declinado_perdido' then 0.00
        else probabilidade
      end,
      fechado_em = case when to_stage.terminal then now() else null end,
      atualizado_em = now(),
      atualizado_por = auth.uid(),
      versao_registro = versao_registro + 1
  where id = p_opportunity_id
  returning * into result_row;

  insert into public.historico_etapas_oportunidades (
    oportunidade_id, etapa_origem_id, etapa_destino_id, motivo, metadados, alterado_por
  ) values (
    p_opportunity_id,
    from_stage.id,
    to_stage.id,
    p_reason,
    jsonb_build_object(
      'pipeline', pipeline_code,
      'from_code', from_stage.codigo,
      'to_code', to_stage.codigo,
      'mover_categories', coalesce(to_jsonb(required_categories), '[]'::jsonb)
    ),
    auth.uid()
  );

  insert into integracao.eventos_a_publicar (
    tipo_agregado, agregado_id, tipo_evento, dados_evento
  ) values (
    'opportunity',
    p_opportunity_id,
    'opportunity.stage_changed',
    jsonb_build_object(
      'opportunity_id', p_opportunity_id,
      'number', result_row.numero,
      'from_stage', from_stage.codigo,
      'to_stage', to_stage.codigo,
      'changed_at', now()
    )
  );

  return result_row;
end;
$$;

notify pgrst, 'reload schema';
commit;

