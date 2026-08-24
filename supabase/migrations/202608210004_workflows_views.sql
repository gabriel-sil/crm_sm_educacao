begin;

create or replace function public.transition_opportunity(
  p_opportunity_id uuid,
  p_to_stage_code text,
  p_mover_answers jsonb default '{}'::jsonb,
  p_reason text default null
)
returns public.opportunities
language plpgsql
security definer
set search_path = public, integration, pg_temp
as $$
declare
  opportunity_row public.opportunities%rowtype;
  pipeline_code text;
  from_stage public.pipeline_stages%rowtype;
  to_stage public.pipeline_stages%rowtype;
  transition_rule public.pipeline_transition_rules%rowtype;
  required_categories text[];
  result_row public.opportunities%rowtype;
begin
  if not public.can_access_opportunity(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  select o.* into opportunity_row
  from public.opportunities o
  where o.id = p_opportunity_id
  for update;

  if not found then
    raise exception 'Oportunidade não encontrada' using errcode = 'P0002';
  end if;

  select p.code into pipeline_code
  from public.pipelines p
  where p.id = opportunity_row.pipeline_id;

  select * into from_stage
  from public.pipeline_stages
  where id = opportunity_row.stage_id;

  select * into to_stage
  from public.pipeline_stages
  where pipeline_id = opportunity_row.pipeline_id
    and code = p_to_stage_code
    and status = 'active';

  if not found then
    raise exception 'Etapa de destino inválida para este funil' using errcode = '23514';
  end if;

  if to_stage.id = from_stage.id then
    return opportunity_row;
  end if;

  if pipeline_code = 'prospecting'
     and to_stage.display_order > from_stage.display_order
     and to_stage.display_order <> from_stage.display_order + 10 then
    raise exception 'Na Prospecção só é permitido avançar uma etapa por vez'
      using errcode = '23514';
  end if;

  select * into transition_rule
  from public.pipeline_transition_rules
  where pipeline_id = opportunity_row.pipeline_id
    and from_stage_id = from_stage.id
    and to_stage_id = to_stage.id;

  if to_stage.display_order > from_stage.display_order and transition_rule.id is null then
    raise exception 'Transição não configurada para este funil' using errcode = '23514';
  end if;

  if transition_rule.requires_core_matrix and not exists (
    select 1
    from public.core_matrix_versions v
    join public.core_matrix_rows r on r.matrix_version_id = v.id
    where v.opportunity_id = p_opportunity_id
      and v.is_current
      and r.core_product_id is not null
  ) then
    raise exception 'A Matriz de Core precisa estar preenchida antes desta etapa'
      using errcode = '23514';
  end if;

  if transition_rule.requires_simulation and not exists (
    select 1
    from public.simulations s
    join public.simulation_revisions r on r.simulation_id = s.id
    where s.opportunity_id = p_opportunity_id
      and s.archived_at is null
  ) then
    raise exception 'É necessário salvar uma simulação antes desta etapa'
      using errcode = '23514';
  end if;

  if transition_rule.requires_full_approval and not exists (
    select 1
    from public.simulations s
    join public.simulation_revisions r
      on r.simulation_id = s.id
     and r.revision_number = s.current_revision
    left join public.approval_requests a
      on a.simulation_revision_id = r.id
     and a.status = 'approved'
    where s.opportunity_id = p_opportunity_id
      and s.archived_at is null
      and (not r.approval_required or a.id is not null)
  ) then
    raise exception 'A simulação precisa estar integralmente aprovada antes desta etapa'
      using errcode = '23514';
  end if;

  select array_agg(category order by display_order)
  into required_categories
  from public.transition_rule_mover_categories
  where transition_rule_id = transition_rule.id;

  if coalesce(jsonb_typeof(p_mover_answers), 'object') <> 'object' then
    raise exception 'As respostas MOVER devem ser enviadas como objeto JSON'
      using errcode = '22023';
  end if;

  insert into public.mover_answers (
    opportunity_id, question_id, answer_text, created_by, updated_by
  )
  select
    p_opportunity_id,
    q.id,
    trim(p_mover_answers ->> q.code),
    auth.uid(),
    auth.uid()
  from public.mover_questions q
  join public.mover_question_sets qs on qs.id = q.question_set_id
  where qs.retired_at is null
    and p_mover_answers ? q.code
    and length(trim(p_mover_answers ->> q.code)) > 0
  on conflict (opportunity_id, question_id) do update
  set answer_text = excluded.answer_text,
      answer_version = public.mover_answers.answer_version + 1,
      updated_at = now(),
      updated_by = auth.uid(),
      row_version = public.mover_answers.row_version + 1;

  if coalesce(cardinality(required_categories), 0) > 0 and exists (
    select 1
    from public.mover_questions q
    join public.mover_question_sets qs on qs.id = q.question_set_id
    where qs.retired_at is null
      and q.category = any(required_categories)
      and q.is_required
      and not exists (
        select 1
        from public.mover_answers a
        where a.opportunity_id = p_opportunity_id
          and a.question_id = q.id
          and length(trim(a.answer_text)) > 0
      )
  ) then
    raise exception 'Todas as respostas MOVER exigidas para a transição devem ser preenchidas'
      using errcode = '23514';
  end if;

  perform set_config('app.workflow_transition', 'allowed', true);

  update public.opportunities
  set stage_id = to_stage.id,
      probability = case to_stage.code
        when 'proposta' then 0.10
        when 'negociacao' then 0.25
        when 'contrato' then 0.45
        when 'ganho' then 0.65
        when 'perdido' then 0.80
        when 'aguardando_assinatura' then 0.90
        when 'contrato_assinado' then 1.00
        when 'declinado_perdido' then 0.00
        else probability
      end,
      closed_at = case when to_stage.is_terminal then now() else null end,
      updated_at = now(),
      updated_by = auth.uid(),
      row_version = row_version + 1
  where id = p_opportunity_id
  returning * into result_row;

  insert into public.opportunity_stage_events (
    opportunity_id, from_stage_id, to_stage_id, reason, metadata, changed_by
  ) values (
    p_opportunity_id,
    from_stage.id,
    to_stage.id,
    p_reason,
    jsonb_build_object(
      'pipeline', pipeline_code,
      'from_code', from_stage.code,
      'to_code', to_stage.code,
      'mover_categories', coalesce(to_jsonb(required_categories), '[]'::jsonb)
    ),
    auth.uid()
  );

  insert into integration.outbox_events (
    aggregate_type, aggregate_id, event_type, payload
  ) values (
    'opportunity',
    p_opportunity_id,
    'opportunity.stage_changed',
    jsonb_build_object(
      'opportunity_id', p_opportunity_id,
      'number', result_row.number,
      'from_stage', from_stage.code,
      'to_stage', to_stage.code,
      'changed_at', now()
    )
  );

  return result_row;
end;
$$;

create or replace function public.generate_proposal_version(
  p_opportunity_id uuid,
  p_simulation_revision_id uuid,
  p_title text,
  p_valid_until date default null,
  p_payment_terms text default null,
  p_payment_conditions text default null,
  p_observations text default null,
  p_public_content jsonb default '{}'::jsonb
)
returns public.proposals
language plpgsql
security definer
set search_path = public, integration, pg_temp
as $$
declare
  revision_row public.simulation_revisions%rowtype;
  simulation_opportunity_id uuid;
  proposal_row public.proposals%rowtype;
  next_version integer;
  school_snapshot jsonb;
  item_record record;
begin
  if not public.can_access_opportunity(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  select r.*
  into revision_row
  from public.simulation_revisions r
  join public.simulations s on s.id = r.simulation_id
  where r.id = p_simulation_revision_id;

  if not found then
    raise exception 'A revisão não pertence à oportunidade' using errcode = '23503';
  end if;

  select s.opportunity_id into simulation_opportunity_id
  from public.simulations s
  where s.id = revision_row.simulation_id;

  if simulation_opportunity_id <> p_opportunity_id then
    raise exception 'A revisão não pertence à oportunidade' using errcode = '23503';
  end if;

  if revision_row.approval_required and not exists (
    select 1
    from public.approval_requests a
    where a.simulation_revision_id = revision_row.id
      and a.status = 'approved'
  ) then
    raise exception 'A simulação precisa estar aprovada antes de gerar a proposta'
      using errcode = '23514';
  end if;

  perform 1 from public.opportunities where id = p_opportunity_id for update;

  select coalesce(max(version), 0) + 1
  into next_version
  from public.proposals
  where opportunity_id = p_opportunity_id;

  select jsonb_build_object(
    'school_id', s.id,
    'school_code', s.school_code,
    'school_name', s.school_name,
    'legal_name', s.legal_name,
    'trade_name', s.trade_name,
    'cnpj', s.cnpj,
    'address', (
      select to_jsonb(a)
      from public.school_addresses a
      where a.school_id = s.id and a.address_type = 'primary'
      order by a.created_at desc
      limit 1
    ),
    'captured_at', now()
  )
  into school_snapshot
  from public.schools s
  join public.opportunities o on o.school_id = s.id
  where o.id = p_opportunity_id;

  insert into public.proposals (
    opportunity_id, simulation_revision_id, version, title, status,
    valid_until, total_value, payment_terms, payment_conditions, observations,
    customer_snapshot, public_content, created_by, updated_by
  ) values (
    p_opportunity_id,
    p_simulation_revision_id,
    next_version,
    coalesce(nullif(trim(p_title), ''), 'Proposta comercial'),
    'draft',
    p_valid_until,
    revision_row.negotiated_revenue,
    p_payment_terms,
    p_payment_conditions,
    p_observations,
    school_snapshot,
    p_public_content,
    auth.uid(),
    auth.uid()
  )
  returning * into proposal_row;

  for item_record in
    select value as item_value, ordinality as item_order
    from jsonb_array_elements(
      coalesce(p_public_content -> 'products', p_public_content -> 'items', '[]'::jsonb)
    ) with ordinality
  loop
    insert into public.proposal_items (
      proposal_id, product_id, product_name_snapshot, segment, quantity,
      unit_value, total_value, discount_rate, description, display_order
    )
    select
      proposal_row.id,
      p.id,
      coalesce(
        nullif(item_record.item_value ->> 'productName', ''),
        nullif(item_record.item_value ->> 'name', ''),
        p.name,
        'Item comercial'
      ),
      nullif(item_record.item_value ->> 'segment', ''),
      greatest(0, coalesce((item_record.item_value ->> 'quantity')::integer, 0)),
      coalesce((item_record.item_value ->> 'unitValue')::numeric, 0),
      coalesce(
        (item_record.item_value ->> 'totalValue')::numeric,
        (item_record.item_value ->> 'value')::numeric,
        0
      ),
      greatest(0, least(1, coalesce((item_record.item_value ->> 'discount')::numeric / 100, 0))),
      nullif(item_record.item_value ->> 'description', ''),
      item_record.item_order
    from (select 1) seed
    left join public.products p
      on p.code = coalesce(
        item_record.item_value ->> 'productId',
        item_record.item_value ->> 'productCode'
      );
  end loop;

  insert into public.proposal_status_events (
    proposal_id, from_status, to_status, reason, changed_by
  ) values (
    proposal_row.id, null, 'draft', 'Versão gerada a partir da simulação', auth.uid()
  );

  update public.simulations
  set status = 'proposal_generated', updated_by = auth.uid()
  where id = revision_row.simulation_id;

  insert into integration.outbox_events (
    aggregate_type, aggregate_id, event_type, payload
  ) values (
    'proposal',
    proposal_row.id,
    'proposal.generated',
    jsonb_build_object(
      'proposal_id', proposal_row.id,
      'opportunity_id', p_opportunity_id,
      'version', proposal_row.version,
      'total_value', proposal_row.total_value,
      'public_token', proposal_row.public_token
    )
  );

  return proposal_row;
end;
$$;

create or replace function public.get_public_proposal(p_public_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', p.id,
    'version', p.version,
    'title', p.title,
    'status', p.status,
    'valid_until', p.valid_until,
    'total_value', p.total_value,
    'payment_terms', p.payment_terms,
    'payment_conditions', p.payment_conditions,
    'observations', p.observations,
    'customer', p.customer_snapshot,
    'content', p.public_content,
    'items', coalesce((
      select jsonb_agg(to_jsonb(i) - 'proposal_id' order by i.display_order)
      from public.proposal_items i
      where i.proposal_id = p.id
    ), '[]'::jsonb),
    'created_at', p.created_at,
    'updated_at', p.updated_at
  )
  from public.proposals p
  where p.public_token = p_public_token
    and p.status in ('sent', 'accepted', 'adjustment_requested');
$$;

create or replace view public.v_pipeline_cards
with (security_invoker = true)
as
select
  o.id,
  o.number,
  o.title,
  o.description,
  o.amount,
  o.probability,
  o.next_meeting_at,
  o.expected_close_at,
  o.closed_at,
  o.transformed_at,
  o.created_at,
  o.updated_at,
  o.opportunity_type,
  o.source_opportunity_id,
  p.code as pipeline_code,
  p.name as pipeline_name,
  ps.code as stage_code,
  ps.name as stage_name,
  ps.color as stage_color,
  ps.display_order as stage_order,
  s.id as school_id,
  s.school_code,
  s.school_name,
  s.cnpj,
  s.website,
  c.id as consultant_id,
  c.full_name as consultant_name,
  c.email as consultant_email,
  t.id as territory_id,
  t.code as territory_code,
  t.name as territory_name,
  n.id as network_id,
  n.code as network_code,
  n.name as network_name,
  m.id as maintainer_id,
  m.code as maintainer_code,
  m.name as maintainer_name
from public.opportunities o
join public.pipelines p on p.id = o.pipeline_id
join public.pipeline_stages ps on ps.id = o.stage_id
join public.schools s on s.id = o.school_id
join public.consultants c on c.id = o.owner_consultant_id
left join public.school_sales_assignments sales
  on sales.school_id = s.id
 and sales.valid_from <= now()
 and (sales.valid_to is null or sales.valid_to > now())
left join public.territories t on t.id = sales.territory_id
left join public.school_organization_assignments org
  on org.school_id = s.id
 and org.valid_from <= now()
 and (org.valid_to is null or org.valid_to > now())
left join public.networks n on n.id = org.network_id
left join public.maintainers m on m.id = org.maintainer_id
where o.archived_at is null;

create or replace view public.v_school_360
with (security_invoker = true)
as
select
  s.id,
  s.school_code,
  s.school_name,
  s.legal_name,
  s.trade_name,
  s.cnpj,
  s.sic_code,
  s.mec_code,
  s.segment,
  s.size_label,
  s.website,
  s.account_status,
  to_jsonb(cp) - 'school_id' as commercial_profile,
  (
    select to_jsonb(a) - 'school_id'
    from public.school_addresses a
    where a.school_id = s.id and a.address_type = 'primary'
    order by a.created_at desc
    limit 1
  ) as primary_address,
  (
    select jsonb_build_object(
      'network', to_jsonb(n),
      'maintainer', to_jsonb(m),
      'valid_from', org.valid_from
    )
    from public.school_organization_assignments org
    left join public.networks n on n.id = org.network_id
    left join public.maintainers m on m.id = org.maintainer_id
    where org.school_id = s.id
      and org.valid_from <= now()
      and (org.valid_to is null or org.valid_to > now())
    order by org.valid_from desc
    limit 1
  ) as organization,
  (
    select jsonb_build_object(
      'consultant', to_jsonb(c),
      'territory', to_jsonb(t),
      'valid_from', sales.valid_from
    )
    from public.school_sales_assignments sales
    join public.consultants c on c.id = sales.consultant_id
    join public.territories t on t.id = sales.territory_id
    where sales.school_id = s.id
      and sales.valid_from <= now()
      and (sales.valid_to is null or sales.valid_to > now())
    order by sales.valid_from desc
    limit 1
  ) as sales_assignment,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'academic_year', enrollment.academic_year,
        'segment_code', segment.code,
        'segment_name', segment.name,
        'grade', enrollment.grade,
        'student_count', enrollment.student_count,
        'measured_at', enrollment.measured_at
      )
      order by enrollment.academic_year desc, segment.display_order, enrollment.grade
    )
    from public.school_enrollment_snapshots enrollment
    join public.education_segments segment on segment.id = enrollment.segment_id
    where enrollment.school_id = s.id
  ), '[]'::jsonb) as enrollments,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'contact', to_jsonb(contact),
        'relationship_role', relation.relationship_role,
        'is_primary', relation.is_primary
      )
      order by relation.is_primary desc, contact.full_name
    )
    from public.school_contacts relation
    join public.contacts contact on contact.id = relation.contact_id
    where relation.school_id = s.id
      and relation.valid_from <= now()
      and (relation.valid_to is null or relation.valid_to > now())
  ), '[]'::jsonb) as contacts,
  (
    select count(*)::integer
    from public.opportunities o
    where o.school_id = s.id and o.archived_at is null
  ) as opportunity_count,
  s.created_at,
  s.updated_at
from public.schools s
left join public.school_commercial_profiles cp on cp.school_id = s.id
where s.archived_at is null;

create or replace view public.v_opportunity_products
with (security_invoker = true)
as
select
  v.opportunity_id,
  v.id as matrix_version_id,
  v.version,
  v.source,
  row.id as core_row_id,
  segment.code as segment_code,
  segment.name as segment_name,
  row.grade,
  row.student_count,
  row.discipline_count,
  product.id as product_id,
  product.code as product_code,
  product.name as product_name,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'contract_year', year.contract_year,
        'discount_rate', year.discount_rate
      )
      order by year.contract_year
    )
    from public.core_matrix_row_years year
    where year.core_row_id = row.id
  ), '[]'::jsonb) as annual_conditions
from public.core_matrix_versions v
join public.core_matrix_rows row on row.matrix_version_id = v.id
join public.education_segments segment on segment.id = row.segment_id
left join public.products product on product.id = row.core_product_id
where v.is_current;

create or replace view public.v_opportunity_detail
with (security_invoker = true)
as
select
  card.*,
  to_jsonb(context) - 'opportunity_id' as context,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'question_code', question.code,
        'category', question.category,
        'question', question.question_text,
        'answer', answer.answer_text,
        'answer_version', answer.answer_version,
        'updated_at', answer.updated_at
      )
      order by question.category, question.display_order
    )
    from public.mover_answers answer
    join public.mover_questions question on question.id = answer.question_id
    where answer.opportunity_id = card.id
  ), '[]'::jsonb) as mover_answers,
  coalesce((
    select jsonb_agg(to_jsonb(product) order by product.segment_name, product.grade)
    from public.v_opportunity_products product
    where product.opportunity_id = card.id
  ), '[]'::jsonb) as core_products,
  (
    select count(*)::integer
    from public.simulations simulation
    where simulation.opportunity_id = card.id and simulation.archived_at is null
  ) as simulation_count,
  (
    select count(*)::integer
    from public.proposals proposal
    where proposal.opportunity_id = card.id
  ) as proposal_count
from public.v_pipeline_cards card
left join public.opportunity_contexts context on context.opportunity_id = card.id;

create or replace view public.v_approval_queue
with (security_invoker = true)
as
select
  request.id,
  request.status,
  request.justification,
  request.requested_role_code,
  request.required_role_code,
  request.requested_by,
  requester.full_name as requested_by_name,
  request.created_at,
  request.decided_by,
  decider.full_name as decided_by_name,
  request.decided_at,
  revision.id as simulation_revision_id,
  revision.revision_number,
  revision.negotiated_revenue,
  revision.margin,
  revision.weighted_discount,
  revision.policy_health,
  simulation.id as simulation_id,
  simulation.name as simulation_name,
  opportunity.id as opportunity_id,
  opportunity.number as opportunity_number,
  opportunity.title as opportunity_title,
  school.id as school_id,
  school.school_name
from public.approval_requests request
join public.simulation_revisions revision on revision.id = request.simulation_revision_id
join public.simulations simulation on simulation.id = revision.simulation_id
join public.opportunities opportunity on opportunity.id = request.opportunity_id
join public.schools school on school.id = opportunity.school_id
left join public.profiles requester on requester.id = request.requested_by
left join public.profiles decider on decider.id = request.decided_by;

create or replace function public.save_simulation_revision(
  p_opportunity_id uuid,
  p_simulation_id uuid,
  p_name text,
  p_input jsonb,
  p_result jsonb,
  p_parameter_version_id uuid default null
)
returns public.simulation_revisions
language plpgsql
security definer
set search_path = public, integration, pg_temp
as $$
declare
  opportunity_row public.opportunities%rowtype;
  simulation_row public.simulations%rowtype;
  parameter_id uuid;
  parameter_snapshot jsonb;
  revision_row public.simulation_revisions%rowtype;
  series_record record;
  product_code text;
  product_record record;
  year_record record;
  series_id uuid;
  series_product_id uuid;
  segment_id uuid;
  required_role text;
  policy_health text;
  row_key text;
begin
  if not public.can_access_opportunity(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  if jsonb_typeof(p_input) <> 'object' or jsonb_typeof(p_result) <> 'object' then
    raise exception 'Entrada e resultado da simulação devem ser objetos JSON'
      using errcode = '22023';
  end if;

  select * into opportunity_row
  from public.opportunities
  where id = p_opportunity_id;

  if p_parameter_version_id is null then
    select id into parameter_id
    from public.commercial_parameter_versions
    where retired_at is null
    order by version desc
    limit 1;
  else
    parameter_id := p_parameter_version_id;
  end if;

  if parameter_id is null then
    raise exception 'Não existe uma política comercial ativa' using errcode = '23514';
  end if;

  select jsonb_build_object(
    'version', to_jsonb(v),
    'products', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'product_id', pv.product_id,
          'code', p.code,
          'name', p.name,
          'category', p.category,
          'price', pv.price,
          'unit_cost', pv.unit_cost,
          'usage_curve', pv.usage_curve,
          'is_active', pv.is_active,
          'available_segments', coalesce((
            select jsonb_agg(segment.name order by segment.display_order)
            from public.product_segment_eligibility eligibility
            join public.education_segments segment on segment.id = eligibility.segment_id
            where eligibility.product_id = p.id
          ), '[]'::jsonb)
        )
        order by p.code
      )
      from public.parameter_product_values pv
      join public.products p on p.id = pv.product_id
      where pv.parameter_version_id = v.id
    ), '[]'::jsonb),
    'approval_tiers', coalesce((
      select jsonb_agg(to_jsonb(t) order by r.hierarchy_rank)
      from public.approval_tiers t
      join public.roles r on r.code = t.role_code
      where t.parameter_version_id = v.id
    ), '[]'::jsonb)
  )
  into parameter_snapshot
  from public.commercial_parameter_versions v
  where v.id = parameter_id;

  if p_simulation_id is null then
    insert into public.simulations (
      opportunity_id, name, status, current_revision, created_by, updated_by
    ) values (
      p_opportunity_id, coalesce(nullif(trim(p_name), ''), 'Simulação'), 'saved', 0,
      auth.uid(), auth.uid()
    )
    returning * into simulation_row;
  else
    select * into simulation_row
    from public.simulations
    where id = p_simulation_id
    for update;

    if not found or simulation_row.opportunity_id <> p_opportunity_id then
      raise exception 'Simulação não encontrada nesta oportunidade' using errcode = 'P0002';
    end if;

    update public.simulations
    set name = coalesce(nullif(trim(p_name), ''), name),
        status = 'saved',
        updated_by = auth.uid()
    where id = simulation_row.id
    returning * into simulation_row;
  end if;

  required_role := case coalesce(p_result #>> '{policy,requiredRole}', '')
    when 'Consultor' then 'consultant'
    when 'Gerente Regional' then 'regional_manager'
    when 'Gerente Nacional' then 'national_manager'
    when 'Diretoria' then 'director'
    when 'Administrador' then 'admin'
    when 'consultant' then 'consultant'
    when 'regional_manager' then 'regional_manager'
    when 'national_manager' then 'national_manager'
    when 'director' then 'director'
    when 'admin' then 'admin'
    else null
  end;

  policy_health := case coalesce(p_result #>> '{policy,health}', '')
    when 'Saudável' then 'healthy'
    when 'Atenção' then 'attention'
    when 'Fora da política' then 'out_of_policy'
    when 'healthy' then 'healthy'
    when 'attention' then 'attention'
    when 'out_of_policy' then 'out_of_policy'
    else null
  end;

  insert into public.simulation_revisions (
    simulation_id, revision_number, parameter_version_id, school_id,
    sale_model, contract_years, installments, competitor, deal_type,
    exit_window, observations, gross_revenue, negotiated_revenue,
    net_revenue, contribution, margin, weighted_discount,
    required_role_code, approval_required, policy_health,
    input_snapshot, result_snapshot, parameter_snapshot, created_by
  ) values (
    simulation_row.id,
    simulation_row.current_revision + 1,
    parameter_id,
    opportunity_row.school_id,
    coalesce(nullif(p_input ->> 'saleModel', ''), 'B2B'),
    greatest(1, least(10, coalesce((p_input ->> 'years')::smallint, 1))),
    greatest(1, coalesce((p_input ->> 'installments')::smallint, 1)),
    nullif(p_input ->> 'competitor', ''),
    nullif(p_input ->> 'dealType', ''),
    nullif(p_input ->> 'exitWindow', ''),
    nullif(p_input ->> 'observations', ''),
    coalesce((p_result ->> 'grossRevenue')::numeric, 0),
    coalesce((p_result ->> 'negotiatedRevenue')::numeric, 0),
    coalesce((p_result ->> 'netRevenue')::numeric, 0),
    coalesce((p_result ->> 'contribution')::numeric, 0),
    coalesce((p_result ->> 'margin')::numeric, 0),
    coalesce((p_result #>> '{policy,weightedDiscount}')::numeric, 0),
    required_role,
    coalesce((p_result ->> 'approvalRequired')::boolean, false),
    policy_health,
    p_input,
    p_result,
    parameter_snapshot,
    auth.uid()
  )
  returning * into revision_row;

  for series_record in
    select value as row_value, ordinality as row_order
    from jsonb_array_elements(coalesce(p_input -> 'seriesRows', '[]'::jsonb))
      with ordinality
  loop
    row_key := series_record.row_value ->> 'id';
    select id into segment_id
    from public.education_segments
    where code = case series_record.row_value ->> 'segment'
      when 'Educação Infantil' then 'educacao_infantil'
      when 'Ensino Fundamental I' then 'fundamental_anos_iniciais'
      when 'Fundamental Anos Iniciais' then 'fundamental_anos_iniciais'
      when 'Ensino Fundamental II' then 'fundamental_anos_finais'
      when 'Fundamental Anos Finais' then 'fundamental_anos_finais'
      when 'Ensino Médio' then 'ensino_medio'
      else series_record.row_value ->> 'segment'
    end;

    if segment_id is null then
      raise exception 'Segmento desconhecido na simulação: %', series_record.row_value ->> 'segment'
        using errcode = '23503';
    end if;

    insert into public.simulation_series (
      simulation_revision_id, segment_id, grade, student_count,
      discipline_count, display_order
    ) values (
      revision_row.id,
      segment_id,
      coalesce(nullif(series_record.row_value ->> 'grade', ''), 'Não informada'),
      greatest(0, coalesce((series_record.row_value ->> 'students')::integer, 0)),
      greatest(1, coalesce((series_record.row_value ->> 'disciplines')::smallint, 1)),
      series_record.row_order
    )
    returning id into series_id;

    product_code := nullif(series_record.row_value ->> 'coreProductId', '');
    if product_code is not null then
      insert into public.simulation_series_products (
        simulation_series_id, product_id, product_kind,
        discount_origin, base_discount_rate
      )
      select
        series_id, p.id, 'core', 'manual',
        coalesce((series_record.row_value #>> '{discounts,0}')::numeric / 100, 0)
      from public.products p
      where p.code = product_code
      returning id into series_product_id;

      if series_product_id is null then
        raise exception 'Produto Core desconhecido: %', product_code using errcode = '23503';
      end if;

      insert into public.simulation_product_years (
        series_product_id, contract_year, discount_rate
      )
      select
        series_product_id,
        ordinality::smallint,
        greatest(0, least(1, value::text::numeric / 100))
      from jsonb_array_elements(coalesce(series_record.row_value -> 'discounts', '[]'::jsonb))
        with ordinality;
    end if;

    for product_record in
      select value as product_code, ordinality as product_order
      from jsonb_array_elements_text(
        coalesce(series_record.row_value -> 'complementaryProductIds', '[]'::jsonb)
      ) with ordinality
    loop
      insert into public.simulation_series_products (
        simulation_series_id, product_id, product_kind,
        discount_origin, base_discount_rate
      )
      select
        series_id,
        p.id,
        'complementary',
        case
          when series_record.row_value #>> array['complementaryDiscountOrigins', product_record.product_code]
            = 'inherited' then 'inherited'
          else 'manual'
        end,
        coalesce((
          series_record.row_value #>> array['complementaryDiscounts', product_record.product_code]
        )::numeric / 100, 0)
      from public.products p
      where p.code = product_record.product_code
      returning id into series_product_id;

      if series_product_id is null then
        raise exception 'Produto complementar desconhecido: %', product_record.product_code
          using errcode = '23503';
      end if;

      insert into public.simulation_product_years (
        series_product_id, contract_year, discount_rate
      )
      select
        series_product_id,
        year_number,
        coalesce((
          series_record.row_value #>> array['complementaryDiscounts', product_record.product_code]
        )::numeric / 100, 0)
      from generate_series(1, revision_row.contract_years) year_number;
    end loop;

    if p_input #> array['ecommerceBySeries', row_key] is not null then
      insert into public.simulation_ecommerce_settings (
        simulation_series_id, selling_price, markup_rate, ecommerce_rate, last_edited
      ) values (
        series_id,
        coalesce((p_input #>> array['ecommerceBySeries', row_key, 'sellingPrice'])::numeric, 0),
        coalesce((p_input #>> array['ecommerceBySeries', row_key, 'markup'])::numeric / 100, 0),
        coalesce((p_input #>> array['ecommerceBySeries', row_key, 'ecommerceRate'])::numeric / 100, 0),
        case when p_input #>> array['ecommerceBySeries', row_key, 'lastEdited'] = 'price'
          then 'price' else 'markup' end
      );
    end if;

    insert into public.simulation_bonus_items (simulation_series_id, quantity)
    values (
      series_id,
      greatest(0, coalesce((p_input #>> array['bonusBySeries', row_key, 'quantity'])::integer, 0))
    );
  end loop;

  for year_record in
    select value as year_value, ordinality as year_order
    from jsonb_array_elements(coalesce(p_result -> 'years', '[]'::jsonb))
      with ordinality
  loop
    insert into public.simulation_years (
      simulation_revision_id, contract_year, sponsorship, sponsorship_payment_date,
      freight_discount_rate, gross_revenue, discounts, negotiated_revenue,
      bonus, freight, ecommerce_revenue, ecommerce_cost, graphic_cost, losses,
      ga, net_revenue, ebitda, taxes, contribution, margin
    ) values (
      revision_row.id,
      coalesce((year_record.year_value ->> 'year')::smallint, year_record.year_order::smallint),
      coalesce((year_record.year_value ->> 'sponsorship')::numeric, 0),
      nullif(p_input #>> array['sponsorshipPaymentDates', (year_record.year_order - 1)::text], '')::date,
      coalesce((p_input #>> array['freightDiscountsByYear', (year_record.year_order - 1)::text])::numeric / 100, 0),
      coalesce((year_record.year_value ->> 'grossRevenue')::numeric, 0),
      coalesce((year_record.year_value ->> 'discounts')::numeric, 0),
      coalesce((year_record.year_value ->> 'negotiatedRevenue')::numeric, 0),
      coalesce((year_record.year_value ->> 'bonus')::numeric, 0),
      coalesce((year_record.year_value ->> 'freight')::numeric, 0),
      coalesce((year_record.year_value ->> 'ecommerceRevenue')::numeric, 0),
      coalesce((year_record.year_value ->> 'ecommerceCost')::numeric, 0),
      coalesce((year_record.year_value ->> 'graphicCost')::numeric, 0),
      coalesce((year_record.year_value ->> 'losses')::numeric, 0),
      coalesce((year_record.year_value ->> 'ga')::numeric, 0),
      coalesce((year_record.year_value ->> 'netRevenue')::numeric, 0),
      coalesce((year_record.year_value ->> 'ebitda')::numeric, 0),
      coalesce((year_record.year_value ->> 'taxes')::numeric, 0),
      coalesce((year_record.year_value ->> 'contribution')::numeric, 0),
      coalesce((year_record.year_value ->> 'margin')::numeric, 0)
    );
  end loop;

  update public.simulations
  set current_revision = revision_row.revision_number,
      status = case when revision_row.approval_required then 'awaiting_approval' else 'saved' end,
      updated_by = auth.uid()
  where id = simulation_row.id;

  insert into integration.outbox_events (
    aggregate_type, aggregate_id, event_type, payload
  ) values (
    'simulation',
    simulation_row.id,
    'simulation.revision_saved',
    jsonb_build_object(
      'simulation_id', simulation_row.id,
      'opportunity_id', p_opportunity_id,
      'revision_id', revision_row.id,
      'revision_number', revision_row.revision_number,
      'approval_required', revision_row.approval_required
    )
  );

  return revision_row;
end;
$$;

create or replace function public.submit_approval(
  p_simulation_revision_id uuid,
  p_justification text,
  p_requested_role_code text default 'consultant'
)
returns public.approval_requests
language plpgsql
security definer
set search_path = public, integration, pg_temp
as $$
declare
  revision_row public.simulation_revisions%rowtype;
  opportunity_id uuid;
  request_row public.approval_requests%rowtype;
begin
  select r.*
  into revision_row
  from public.simulation_revisions r
  join public.simulations s on s.id = r.simulation_id
  where r.id = p_simulation_revision_id;

  if not found then
    raise exception 'Revisão de simulação não encontrada ou sem acesso'
      using errcode = '42501';
  end if;

  select s.opportunity_id into opportunity_id
  from public.simulations s
  where s.id = revision_row.simulation_id;

  if not public.can_access_opportunity(opportunity_id) then
    raise exception 'Revisão de simulação não encontrada ou sem acesso'
      using errcode = '42501';
  end if;

  if not revision_row.approval_required then
    raise exception 'Esta revisão está dentro da política e não exige aprovação'
      using errcode = '23514';
  end if;

  if revision_row.required_role_code is null then
    raise exception 'A revisão não possui uma alçada de aprovação válida'
      using errcode = '23514';
  end if;

  insert into public.approval_requests (
    simulation_revision_id, opportunity_id, requested_by,
    requested_role_code, required_role_code, justification, updated_by
  ) values (
    p_simulation_revision_id, opportunity_id, auth.uid(),
    p_requested_role_code, revision_row.required_role_code,
    coalesce(nullif(trim(p_justification), ''), 'Aprovação da condição comercial'),
    auth.uid()
  )
  returning * into request_row;

  insert into public.approval_events (
    approval_request_id, event_type, author_profile_id, author_role_code, event_text
  ) values (
    request_row.id, 'requested', auth.uid(), p_requested_role_code, request_row.justification
  );

  update public.simulations
  set status = 'awaiting_approval', updated_by = auth.uid()
  where id = revision_row.simulation_id;

  insert into integration.outbox_events (
    aggregate_type, aggregate_id, event_type, payload
  ) values (
    'approval',
    request_row.id,
    'approval.requested',
    jsonb_build_object(
      'approval_request_id', request_row.id,
      'opportunity_id', opportunity_id,
      'required_role', request_row.required_role_code
    )
  );

  return request_row;
end;
$$;

create or replace function public.decide_approval(
  p_approval_request_id uuid,
  p_decision text,
  p_comment text default null
)
returns public.approval_requests
language plpgsql
security definer
set search_path = public, integration, pg_temp
as $$
declare
  request_row public.approval_requests%rowtype;
  required_rank integer;
  actor_rank integer;
begin
  if p_decision not in ('approved', 'rejected') then
    raise exception 'A decisão deve ser approved ou rejected' using errcode = '22023';
  end if;

  select * into request_row
  from public.approval_requests
  where id = p_approval_request_id
  for update;

  if not found or not public.can_access_opportunity(request_row.opportunity_id) then
    raise exception 'Solicitação não encontrada ou sem acesso' using errcode = '42501';
  end if;

  if request_row.status <> 'pending' then
    raise exception 'Esta solicitação já foi decidida' using errcode = '23514';
  end if;

  select hierarchy_rank into required_rank
  from public.roles where code = request_row.required_role_code;

  select max(r.hierarchy_rank) into actor_rank
  from public.profile_roles pr
  join public.roles r on r.code = pr.role_code
  where pr.profile_id = auth.uid()
    and pr.valid_from <= current_date
    and (pr.valid_to is null or pr.valid_to >= current_date);

  if coalesce(actor_rank, 0) < required_rank then
    raise exception 'O perfil atual não possui a alçada necessária'
      using errcode = '42501';
  end if;

  update public.approval_requests
  set status = p_decision,
      decided_by = auth.uid(),
      decided_at = now(),
      updated_by = auth.uid()
  where id = p_approval_request_id
  returning * into request_row;

  insert into public.approval_events (
    approval_request_id, event_type, author_profile_id, event_text
  ) values (
    request_row.id,
    case when p_decision = 'approved' then 'approved' else 'rejected' end,
    auth.uid(),
    nullif(trim(p_comment), '')
  );

  update public.simulations s
  set status = case when p_decision = 'approved' then 'approved' else 'rejected' end,
      updated_by = auth.uid()
  from public.simulation_revisions r
  where r.id = request_row.simulation_revision_id
    and s.id = r.simulation_id;

  insert into integration.outbox_events (
    aggregate_type, aggregate_id, event_type, payload
  ) values (
    'approval',
    request_row.id,
    'approval.' || p_decision,
    jsonb_build_object(
      'approval_request_id', request_row.id,
      'opportunity_id', request_row.opportunity_id,
      'decision', p_decision,
      'decided_at', request_row.decided_at
    )
  );

  return request_row;
end;
$$;


create or replace function public.convert_prospect_to_base(p_source_opportunity_id uuid)
returns public.opportunities
language plpgsql
security definer
set search_path = public, integration, pg_temp
as $$
declare
  source_row public.opportunities%rowtype;
  source_pipeline_code text;
  source_stage_code text;
  target_pipeline_id uuid;
  target_stage_id uuid;
  target_stage_probability numeric(9,6);
  target_row public.opportunities%rowtype;
  new_matrix_id uuid;
  old_matrix_id uuid;
begin
  if not public.can_access_opportunity(p_source_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  select o.* into source_row
  from public.opportunities o
  where o.id = p_source_opportunity_id
  for update;

  if not found then
    raise exception 'Oportunidade de Prospecção não encontrada' using errcode = 'P0002';
  end if;

  select p.code, s.code
  into source_pipeline_code, source_stage_code
  from public.pipelines p
  join public.pipeline_stages s on s.id = source_row.stage_id
  where p.id = source_row.pipeline_id;

  if source_pipeline_code <> 'prospecting' then
    raise exception 'Somente oportunidades de Prospecção podem ser convertidas'
      using errcode = '23514';
  end if;

  if source_stage_code <> 'contrato_assinado' then
    raise exception 'A conversão para Base exige contrato assinado'
      using errcode = '23514';
  end if;

  if exists (
    select 1 from public.opportunities
    where source_opportunity_id = p_source_opportunity_id
      and archived_at is null
  ) then
    raise exception 'Esta oportunidade já possui uma conversão ativa na Base'
      using errcode = '23505';
  end if;

  select p.id, s.id
  into target_pipeline_id, target_stage_id
  from public.pipelines p
  join public.pipeline_stages s on s.pipeline_id = p.id and s.code = 'proposta'
  where p.code = 'base';

  target_stage_probability := 0.10;

  insert into public.opportunities (
    number, school_id, pipeline_id, stage_id, owner_consultant_id,
    source_opportunity_id, copied_from_id, opportunity_type, title, description,
    amount, probability, next_meeting_at, expected_close_at,
    transformed_at, created_by, updated_by
  ) values (
    'BASE-' || lpad(nextval('public.opportunity_number_seq')::text, 6, '0'),
    source_row.school_id,
    target_pipeline_id,
    target_stage_id,
    source_row.owner_consultant_id,
    source_row.id,
    source_row.id,
    case when source_row.opportunity_type = 'new_sale' then 'renewal' else source_row.opportunity_type end,
    source_row.title,
    source_row.description,
    source_row.amount,
    target_stage_probability,
    source_row.next_meeting_at,
    source_row.expected_close_at,
    now(),
    auth.uid(),
    auth.uid()
  )
  returning * into target_row;

  insert into public.opportunity_contexts (
    opportunity_id, pains, needs, objective, current_competitor,
    commercial_deal_type, contract_years, exit_window, commercial_strategy,
    executive_summary, observations, created_by, updated_by
  )
  select
    target_row.id, pains, needs, objective, current_competitor,
    commercial_deal_type, contract_years, exit_window, commercial_strategy,
    executive_summary, observations, auth.uid(), auth.uid()
  from public.opportunity_contexts
  where opportunity_id = source_row.id;

  insert into public.opportunity_contacts (
    opportunity_id, contact_id, participation_role, is_primary, copied_from_id, created_by
  )
  select target_row.id, contact_id, participation_role, is_primary, id, auth.uid()
  from public.opportunity_contacts
  where opportunity_id = source_row.id;

  insert into public.opportunity_activities (
    opportunity_id, activity_type, title, description, occurred_at,
    copied_from_id, created_by, archived_at
  )
  select target_row.id, activity_type, title, description, occurred_at,
    id, auth.uid(), archived_at
  from public.opportunity_activities
  where opportunity_id = source_row.id;

  insert into public.opportunity_notes (
    opportunity_id, body, archived_at, copied_from_id, created_by, updated_by
  )
  select target_row.id, body, archived_at, id, auth.uid(), auth.uid()
  from public.opportunity_notes
  where opportunity_id = source_row.id;

  insert into public.mover_answers (
    opportunity_id, question_id, answer_text, answer_version,
    copied_from_id, created_by, updated_by
  )
  select target_row.id, question_id, answer_text, answer_version,
    id, auth.uid(), auth.uid()
  from public.mover_answers
  where opportunity_id = source_row.id;

  select id into old_matrix_id
  from public.core_matrix_versions
  where opportunity_id = source_row.id and is_current;

  if old_matrix_id is not null then
    insert into public.core_matrix_versions (
      opportunity_id, version, source, is_current, copied_from_id, created_by
    ) values (
      target_row.id, 1, 'migration', true, old_matrix_id, auth.uid()
    )
    returning id into new_matrix_id;

    insert into public.core_matrix_rows (
      matrix_version_id, segment_id, grade, student_count, core_product_id,
      discipline_count, display_order, copied_from_id
    )
    select
      new_matrix_id, segment_id, grade, student_count, core_product_id,
      discipline_count, display_order, id
    from public.core_matrix_rows
    where matrix_version_id = old_matrix_id;

    insert into public.core_matrix_row_years (
      core_row_id, contract_year, discount_rate
    )
    select new_row.id, old_year.contract_year, old_year.discount_rate
    from public.core_matrix_rows new_row
    join public.core_matrix_row_years old_year
      on old_year.core_row_id = new_row.copied_from_id
    where new_row.matrix_version_id = new_matrix_id;
  end if;

  insert into public.simulations (
    opportunity_id, name, status, current_revision, copied_from_id,
    archived_at, created_by, updated_by
  )
  select
    target_row.id, name, status, current_revision, id,
    archived_at, auth.uid(), auth.uid()
  from public.simulations
  where opportunity_id = source_row.id;

  insert into public.simulation_revisions (
    simulation_id, revision_number, parameter_version_id, school_id,
    sale_model, contract_years, installments, competitor, deal_type,
    exit_window, observations, gross_revenue, negotiated_revenue, net_revenue,
    contribution, margin, weighted_discount, required_role_code,
    approval_required, policy_health, input_snapshot, result_snapshot,
    parameter_snapshot, audit_status, copied_from_id, created_by
  )
  select
    new_sim.id, old_rev.revision_number, old_rev.parameter_version_id, old_rev.school_id,
    old_rev.sale_model, old_rev.contract_years, old_rev.installments, old_rev.competitor,
    old_rev.deal_type, old_rev.exit_window, old_rev.observations,
    old_rev.gross_revenue, old_rev.negotiated_revenue, old_rev.net_revenue,
    old_rev.contribution, old_rev.margin, old_rev.weighted_discount,
    old_rev.required_role_code, old_rev.approval_required, old_rev.policy_health,
    old_rev.input_snapshot, old_rev.result_snapshot, old_rev.parameter_snapshot,
    old_rev.audit_status, old_rev.id, auth.uid()
  from public.simulation_revisions old_rev
  join public.simulations old_sim on old_sim.id = old_rev.simulation_id
  join public.simulations new_sim on new_sim.copied_from_id = old_sim.id
  where old_sim.opportunity_id = source_row.id
    and new_sim.opportunity_id = target_row.id;

  insert into public.simulation_series (
    simulation_revision_id, segment_id, grade, student_count,
    discipline_count, display_order, copied_from_id
  )
  select
    new_rev.id, old_series.segment_id, old_series.grade, old_series.student_count,
    old_series.discipline_count, old_series.display_order, old_series.id
  from public.simulation_series old_series
  join public.simulation_revisions old_rev on old_rev.id = old_series.simulation_revision_id
  join public.simulation_revisions new_rev on new_rev.copied_from_id = old_rev.id
  join public.simulations new_sim on new_sim.id = new_rev.simulation_id
  where new_sim.opportunity_id = target_row.id;

  insert into public.simulation_series_products (
    simulation_series_id, product_id, product_kind, discount_origin,
    base_discount_rate, copied_from_id
  )
  select
    new_series.id, old_product.product_id, old_product.product_kind,
    old_product.discount_origin, old_product.base_discount_rate, old_product.id
  from public.simulation_series_products old_product
  join public.simulation_series new_series
    on new_series.copied_from_id = old_product.simulation_series_id
  join public.simulation_revisions new_rev on new_rev.id = new_series.simulation_revision_id
  join public.simulations new_sim on new_sim.id = new_rev.simulation_id
  where new_sim.opportunity_id = target_row.id;

  insert into public.simulation_product_years (
    series_product_id, contract_year, discount_rate
  )
  select new_product.id, old_year.contract_year, old_year.discount_rate
  from public.simulation_series_products new_product
  join public.simulation_product_years old_year
    on old_year.series_product_id = new_product.copied_from_id
  join public.simulation_series new_series on new_series.id = new_product.simulation_series_id
  join public.simulation_revisions new_rev on new_rev.id = new_series.simulation_revision_id
  join public.simulations new_sim on new_sim.id = new_rev.simulation_id
  where new_sim.opportunity_id = target_row.id;

  insert into public.simulation_years (
    simulation_revision_id, contract_year, sponsorship, sponsorship_payment_date,
    freight_discount_rate, gross_revenue, discounts, negotiated_revenue,
    bonus, freight, ecommerce_revenue, ecommerce_cost, graphic_cost, losses,
    ga, net_revenue, ebitda, taxes, contribution, margin
  )
  select
    new_rev.id, y.contract_year, y.sponsorship, y.sponsorship_payment_date,
    y.freight_discount_rate, y.gross_revenue, y.discounts, y.negotiated_revenue,
    y.bonus, y.freight, y.ecommerce_revenue, y.ecommerce_cost, y.graphic_cost,
    y.losses, y.ga, y.net_revenue, y.ebitda, y.taxes, y.contribution, y.margin
  from public.simulation_years y
  join public.simulation_revisions new_rev on new_rev.copied_from_id = y.simulation_revision_id
  join public.simulations new_sim on new_sim.id = new_rev.simulation_id
  where new_sim.opportunity_id = target_row.id;

  insert into public.simulation_ecommerce_settings (
    simulation_series_id, selling_price, markup_rate, ecommerce_rate, last_edited
  )
  select
    new_series.id, e.selling_price, e.markup_rate, e.ecommerce_rate, e.last_edited
  from public.simulation_ecommerce_settings e
  join public.simulation_series new_series on new_series.copied_from_id = e.simulation_series_id
  join public.simulation_revisions new_rev on new_rev.id = new_series.simulation_revision_id
  join public.simulations new_sim on new_sim.id = new_rev.simulation_id
  where new_sim.opportunity_id = target_row.id;

  insert into public.simulation_bonus_items (simulation_series_id, quantity)
  select new_series.id, b.quantity
  from public.simulation_bonus_items b
  join public.simulation_series new_series on new_series.copied_from_id = b.simulation_series_id
  join public.simulation_revisions new_rev on new_rev.id = new_series.simulation_revision_id
  join public.simulations new_sim on new_sim.id = new_rev.simulation_id
  where new_sim.opportunity_id = target_row.id;

  insert into public.approval_requests (
    simulation_revision_id, opportunity_id, requested_by, requested_role_code,
    required_role_code, status, justification, decided_by, decided_at,
    copied_from_id, updated_by
  )
  select
    new_rev.id, target_row.id, a.requested_by, a.requested_role_code,
    a.required_role_code, a.status, a.justification, a.decided_by, a.decided_at,
    a.id, auth.uid()
  from public.approval_requests a
  join public.simulation_revisions new_rev on new_rev.copied_from_id = a.simulation_revision_id
  join public.simulations new_sim on new_sim.id = new_rev.simulation_id
  where new_sim.opportunity_id = target_row.id;

  insert into public.approval_events (
    approval_request_id, event_type, author_profile_id,
    author_role_code, event_text, created_at
  )
  select
    new_request.id, e.event_type, e.author_profile_id,
    e.author_role_code, e.event_text, e.created_at
  from public.approval_events e
  join public.approval_requests new_request on new_request.copied_from_id = e.approval_request_id
  where new_request.opportunity_id = target_row.id;

  insert into public.proposals (
    opportunity_id, simulation_revision_id, version, title, status,
    valid_until, total_value, payment_terms, payment_conditions, observations,
    customer_snapshot, public_content, copied_from_id, created_by, updated_by
  )
  select
    target_row.id, new_rev.id, p.version, p.title, p.status,
    p.valid_until, p.total_value, p.payment_terms, p.payment_conditions,
    p.observations, p.customer_snapshot, p.public_content, p.id,
    auth.uid(), auth.uid()
  from public.proposals p
  left join public.simulation_revisions new_rev on new_rev.copied_from_id = p.simulation_revision_id
  where p.opportunity_id = source_row.id;

  insert into public.proposal_items (
    proposal_id, product_id, product_name_snapshot, segment, quantity,
    unit_value, total_value, discount_rate, description, display_order
  )
  select
    new_proposal.id, item.product_id, item.product_name_snapshot, item.segment,
    item.quantity, item.unit_value, item.total_value, item.discount_rate,
    item.description, item.display_order
  from public.proposal_items item
  join public.proposals new_proposal on new_proposal.copied_from_id = item.proposal_id
  where new_proposal.opportunity_id = target_row.id;

  insert into public.proposal_status_events (
    proposal_id, from_status, to_status, reason, changed_by, changed_at
  )
  select
    new_proposal.id, e.from_status, e.to_status, e.reason, e.changed_by, e.changed_at
  from public.proposal_status_events e
  join public.proposals new_proposal on new_proposal.copied_from_id = e.proposal_id
  where new_proposal.opportunity_id = target_row.id;

  update public.opportunities
  set transformed_at = now(), updated_by = auth.uid()
  where id = source_row.id;

  insert into public.opportunity_stage_events (
    opportunity_id, to_stage_id, reason, metadata, changed_by
  ) values (
    target_row.id,
    target_row.stage_id,
    'Conversão transacional de Prospecção para Base',
    jsonb_build_object('source_opportunity_id', source_row.id),
    auth.uid()
  );

  insert into integration.outbox_events (
    aggregate_type, aggregate_id, event_type, payload
  ) values (
    'opportunity',
    target_row.id,
    'opportunity.converted_to_base',
    jsonb_build_object(
      'source_opportunity_id', source_row.id,
      'base_opportunity_id', target_row.id,
      'base_number', target_row.number,
      'converted_at', now()
    )
  );

  return target_row;
end;
$$;

create or replace function public.update_proposal_status(
  p_proposal_id uuid,
  p_status text,
  p_reason text default null
)
returns public.proposals
language plpgsql
security definer
set search_path = public, integration, pg_temp
as $$
declare
  proposal_row public.proposals%rowtype;
  prior_status text;
begin
  select * into proposal_row
  from public.proposals
  where id = p_proposal_id
  for update;

  if not found or not public.can_access_opportunity(proposal_row.opportunity_id) then
    raise exception 'Proposta não encontrada ou sem acesso' using errcode = '42501';
  end if;
  if p_status not in ('draft', 'sent', 'accepted', 'adjustment_requested', 'rejected') then
    raise exception 'Status de proposta inválido' using errcode = '22023';
  end if;
  if proposal_row.status = p_status then
    return proposal_row;
  end if;

  prior_status := proposal_row.status;
  update public.proposals
  set status = p_status, updated_by = auth.uid()
  where id = p_proposal_id
  returning * into proposal_row;

  insert into public.proposal_status_events (
    proposal_id, from_status, to_status, reason, changed_by
  ) values (
    p_proposal_id, prior_status, p_status, p_reason, auth.uid()
  );

  insert into integration.outbox_events (
    aggregate_type, aggregate_id, event_type, payload
  ) values (
    'proposal', p_proposal_id, 'proposal.status_changed',
    jsonb_build_object('from_status', prior_status, 'to_status', p_status)
  );
  return proposal_row;
end;
$$;

create or replace function public.publish_commercial_parameters(p_parameters jsonb)
returns public.commercial_parameter_versions
language plpgsql
security definer
set search_path = public, integration, pg_temp
as $$
declare
  version_row public.commercial_parameter_versions%rowtype;
  next_version integer;
  product_entry record;
  tier_entry record;
begin
  if not public.can_manage_master_data() then
    raise exception 'Somente Diretoria ou Administrador pode publicar a política comercial'
      using errcode = '42501';
  end if;
  if jsonb_typeof(p_parameters) <> 'object' then
    raise exception 'Parâmetros inválidos' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('crm_sm_commercial_parameters'));
  select coalesce(max(version), 0) + 1 into next_version
  from public.commercial_parameter_versions;

  update public.commercial_parameter_versions
  set retired_at = now()
  where retired_at is null;

  insert into public.commercial_parameter_versions (
    version, campaign_year, freight_base_rate, default_ecommerce_rate,
    loss_rate, ga_rate, tax_rate, minimum_margin, attention_margin,
    parameter_snapshot, effective_from, created_by
  ) values (
    next_version,
    coalesce((p_parameters ->> 'campaignYear')::smallint, extract(year from current_date)::smallint),
    coalesce((p_parameters ->> 'freightBaseRate')::numeric, 0),
    coalesce((p_parameters ->> 'defaultEcommerceRate')::numeric, 0),
    coalesce((p_parameters ->> 'lossRate')::numeric, 0),
    coalesce((p_parameters ->> 'gaRate')::numeric, 0),
    coalesce((p_parameters ->> 'taxRate')::numeric, 0),
    coalesce((p_parameters ->> 'minimumMargin')::numeric, 0),
    coalesce((p_parameters ->> 'attentionMargin')::numeric, 0),
    p_parameters,
    now(),
    auth.uid()
  )
  returning * into version_row;

  for product_entry in
    select key as product_code, value as product_value
    from jsonb_each(coalesce(p_parameters -> 'products', '{}'::jsonb))
  loop
    insert into public.parameter_product_values (
      parameter_version_id, product_id, price, unit_cost, usage_curve, is_active
    )
    select
      version_row.id,
      product.id,
      coalesce((product_entry.product_value ->> 'price')::numeric, 0),
      coalesce((product_entry.product_value ->> 'unitCost')::numeric, 0),
      coalesce((product_entry.product_value ->> 'usageCurve')::numeric, 1),
      coalesce((product_entry.product_value ->> 'active')::boolean, true)
    from public.products product
    where product.code = product_entry.product_code;
  end loop;

  for tier_entry in
    select value as tier_value
    from jsonb_array_elements(coalesce(p_parameters -> 'approvalTiers', '[]'::jsonb))
  loop
    insert into public.approval_tiers (
      parameter_version_id, role_code, max_discount, is_enabled
    ) values (
      version_row.id,
      case tier_entry.tier_value ->> 'role'
        when 'Consultor' then 'consultant'
        when 'Gerente Regional' then 'regional_manager'
        when 'Gerente Nacional' then 'national_manager'
        when 'Diretoria' then 'director'
        when 'Administrador' then 'admin'
        else tier_entry.tier_value ->> 'role'
      end,
      nullif(tier_entry.tier_value ->> 'maxDiscount', '')::numeric,
      coalesce((tier_entry.tier_value ->> 'enabled')::boolean, true)
    );
  end loop;

  insert into integration.outbox_events (
    aggregate_type, aggregate_id, event_type, payload
  ) values (
    'commercial_parameter_version', version_row.id, 'commercial_parameters.published',
    jsonb_build_object('id', version_row.id, 'version', version_row.version)
  );
  return version_row;
end;
$$;

create or replace function public.comment_approval(
  p_approval_request_id uuid,
  p_comment text,
  p_author_role_code text default null
)
returns public.approval_events
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  opportunity_id uuid;
  event_row public.approval_events%rowtype;
begin
  select a.opportunity_id into opportunity_id
  from public.approval_requests a
  where a.id = p_approval_request_id;

  if opportunity_id is null or not public.can_access_opportunity(opportunity_id) then
    raise exception 'Solicitação não encontrada ou sem acesso' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_comment, ''))) = 0 then
    raise exception 'O comentário não pode ser vazio' using errcode = '22023';
  end if;

  insert into public.approval_events (
    approval_request_id, event_type, author_profile_id, author_role_code, event_text
  ) values (
    p_approval_request_id, 'commented', auth.uid(), p_author_role_code, trim(p_comment)
  )
  returning * into event_row;
  return event_row;
end;
$$;

create or replace function private.guard_opportunity_stage_update()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if new.stage_id is distinct from old.stage_id
     and coalesce(current_setting('app.workflow_transition', true), '') <> 'allowed'
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Mudanças de etapa devem usar transition_opportunity()'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger opportunities_stage_workflow_guard
before update of stage_id on public.opportunities
for each row execute function private.guard_opportunity_stage_update();

create or replace function public.save_core_matrix_version(
  p_opportunity_id uuid,
  p_rows jsonb,
  p_source text default 'products'
)
returns public.core_matrix_versions
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  version_row public.core_matrix_versions%rowtype;
  next_version integer;
  row_record record;
  row_id uuid;
  segment_id uuid;
  product_id uuid;
begin
  if not public.can_access_opportunity(p_opportunity_id) then
    raise exception 'Acesso negado à oportunidade' using errcode = '42501';
  end if;

  if p_source not in ('migration', 'products', 'simulator') then
    raise exception 'Origem da Matriz de Core inválida' using errcode = '22023';
  end if;

  if jsonb_typeof(p_rows) <> 'array' then
    raise exception 'As linhas da Matriz de Core devem ser um array JSON'
      using errcode = '22023';
  end if;

  perform 1 from public.opportunities where id = p_opportunity_id for update;
  select coalesce(max(version), 0) + 1 into next_version
  from public.core_matrix_versions where opportunity_id = p_opportunity_id;

  update public.core_matrix_versions
  set is_current = false
  where opportunity_id = p_opportunity_id and is_current;

  insert into public.core_matrix_versions (
    opportunity_id, version, source, is_current, created_by
  ) values (
    p_opportunity_id, next_version, p_source, true, auth.uid()
  )
  returning * into version_row;

  for row_record in
    select value as row_value, ordinality as row_order
    from jsonb_array_elements(p_rows) with ordinality
  loop
    select id into segment_id
    from public.education_segments
    where code = case row_record.row_value ->> 'segment'
      when 'Educação Infantil' then 'educacao_infantil'
      when 'Ensino Fundamental I' then 'fundamental_anos_iniciais'
      when 'Fundamental Anos Iniciais' then 'fundamental_anos_iniciais'
      when 'Ensino Fundamental II' then 'fundamental_anos_finais'
      when 'Fundamental Anos Finais' then 'fundamental_anos_finais'
      when 'Ensino Médio' then 'ensino_medio'
      else row_record.row_value ->> 'segment'
    end;

    select id into product_id
    from public.products
    where code = nullif(row_record.row_value ->> 'coreProductId', '');

    insert into public.core_matrix_rows (
      matrix_version_id, segment_id, grade, student_count,
      core_product_id, discipline_count, display_order
    ) values (
      version_row.id,
      segment_id,
      coalesce(nullif(row_record.row_value ->> 'grade', ''), 'Não informada'),
      greatest(0, coalesce((row_record.row_value ->> 'students')::integer, 0)),
      product_id,
      greatest(1, coalesce((row_record.row_value ->> 'disciplines')::smallint, 1)),
      row_record.row_order
    )
    returning id into row_id;

    insert into public.core_matrix_row_years (
      core_row_id, contract_year, discount_rate
    )
    select
      row_id,
      ordinality::smallint,
      greatest(0, least(1, value::text::numeric / 100))
    from jsonb_array_elements(
      coalesce(row_record.row_value -> 'discounts', '[]'::jsonb)
    ) with ordinality;
  end loop;

  return version_row;
end;
$$;

revoke all on function public.transition_opportunity(uuid, text, jsonb, text) from public;
revoke all on function public.convert_prospect_to_base(uuid) from public;
revoke all on function public.save_simulation_revision(uuid, uuid, text, jsonb, jsonb, uuid) from public;
revoke all on function public.submit_approval(uuid, text, text) from public;
revoke all on function public.decide_approval(uuid, text, text) from public;
revoke all on function public.generate_proposal_version(uuid, uuid, text, date, text, text, text, jsonb) from public;
revoke all on function public.get_public_proposal(uuid) from public;
revoke all on function public.save_core_matrix_version(uuid, jsonb, text) from public;
revoke all on function public.comment_approval(uuid, text, text) from public;
revoke all on function public.publish_commercial_parameters(jsonb) from public;
revoke all on function public.update_proposal_status(uuid, text, text) from public;

grant execute on function public.transition_opportunity(uuid, text, jsonb, text) to authenticated;
grant execute on function public.convert_prospect_to_base(uuid) to authenticated;
grant execute on function public.save_simulation_revision(uuid, uuid, text, jsonb, jsonb, uuid) to authenticated;
grant execute on function public.submit_approval(uuid, text, text) to authenticated;
grant execute on function public.decide_approval(uuid, text, text) to authenticated;
grant execute on function public.generate_proposal_version(uuid, uuid, text, date, text, text, text, jsonb) to authenticated;
grant execute on function public.get_public_proposal(uuid) to anon, authenticated;
grant execute on function public.save_core_matrix_version(uuid, jsonb, text) to authenticated;
grant execute on function public.comment_approval(uuid, text, text) to authenticated;
grant execute on function public.publish_commercial_parameters(jsonb) to authenticated;
grant execute on function public.update_proposal_status(uuid, text, text) to authenticated;

grant select on public.v_pipeline_cards, public.v_school_360,
  public.v_opportunity_products, public.v_opportunity_detail,
  public.v_approval_queue to authenticated;

commit;
