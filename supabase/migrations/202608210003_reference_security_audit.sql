begin;

-- Reference data belongs to migrations: these rows define the workflow contract.
insert into public.roles (code, name, hierarchy_rank) values
  ('consultant', 'Consultor', 10),
  ('regional_manager', 'Gerente Regional', 20),
  ('national_manager', 'Gerente Nacional', 30),
  ('director', 'Diretoria', 40),
  ('admin', 'Administrador', 50)
on conflict (code) do update
set name = excluded.name, hierarchy_rank = excluded.hierarchy_rank;

insert into public.business_verticals (code, name) values
  ('educacao_basica', 'Educação Básica'),
  ('educacao_infantil', 'Educação Infantil'),
  ('idiomas', 'Idiomas')
on conflict (code) do update set name = excluded.name;

insert into public.sales_regions (code, name) values
  ('sudeste', 'Sudeste'),
  ('sul', 'Sul'),
  ('centro_oeste', 'Centro-Oeste'),
  ('nordeste', 'Nordeste'),
  ('norte', 'Norte')
on conflict (code) do update set name = excluded.name;

insert into public.education_segments (code, name, display_order) values
  ('educacao_infantil', 'Educação Infantil', 10),
  ('fundamental_anos_iniciais', 'Fundamental - Anos Iniciais', 20),
  ('fundamental_anos_finais', 'Fundamental - Anos Finais', 30),
  ('ensino_medio', 'Ensino Médio', 40)
on conflict (code) do update
set name = excluded.name, display_order = excluded.display_order;

insert into public.pipelines (code, name, display_order) values
  ('prospecting', 'Prospecção', 10),
  ('base', 'Base', 20)
on conflict (code) do update
set name = excluded.name, display_order = excluded.display_order;

with stage_seed(pipeline_code, code, name, display_order, color, is_terminal, outcome) as (
  values
    ('prospecting', 'proposta', 'Não iniciada', 10, '#94A3B8', false, null),
    ('prospecting', 'negociacao', 'Diagnóstico (MQL)', 20, '#60A5FA', false, null),
    ('prospecting', 'contrato', 'Validação Pedagógica (SQL)', 30, '#A78BFA', false, null),
    ('prospecting', 'ganho', 'Proposta Comercial (SAL)', 40, '#FBBF24', false, null),
    ('prospecting', 'perdido', 'Negociação (SAL)', 50, '#FB923C', false, null),
    ('prospecting', 'aguardando_assinatura', 'Aguardando Assinatura (SAL)', 60, '#38BDF8', false, null),
    ('prospecting', 'contrato_assinado', 'Contrato Assinado (WON)', 70, '#10B981', true, 'won'),
    ('prospecting', 'declinado_perdido', 'Declinado / Perdido', 80, '#FB7185', true, 'lost'),
    ('base', 'proposta', 'Não iniciada', 10, '#94A3B8', false, null),
    ('base', 'negociacao', 'Diagnóstico (MQL)', 20, '#60A5FA', false, null),
    ('base', 'contrato', 'Validação Pedagógica (SQL)', 30, '#A78BFA', false, null),
    ('base', 'ganho', 'Proposta Comercial (SAL)', 40, '#FBBF24', false, null),
    ('base', 'perdido', 'Negociação (SAL)', 50, '#FB923C', false, null),
    ('base', 'aguardando_assinatura', 'Aguardando Assinatura (SAL)', 60, '#38BDF8', false, null),
    ('base', 'contrato_assinado', 'Contrato Assinado (WON)', 70, '#10B981', true, 'won'),
    ('base', 'declinado_perdido', 'Declinado / Perdido', 80, '#FB7185', true, 'lost')
)
insert into public.pipeline_stages
  (pipeline_id, code, name, display_order, color, is_terminal, outcome)
select p.id, s.code, s.name, s.display_order, s.color, s.is_terminal, s.outcome
from stage_seed s
join public.pipelines p on p.code = s.pipeline_code
on conflict (pipeline_id, code) do update set
  name = excluded.name,
  display_order = excluded.display_order,
  color = excluded.color,
  is_terminal = excluded.is_terminal,
  outcome = excluded.outcome;

with rule_seed(
  pipeline_code, from_code, to_code, confirmation, requires_core,
  requires_simulation, requires_full_approval, only_next_stage
) as (
  values
    ('prospecting', 'proposta', 'negociacao', true, true, false, false, true),
    ('prospecting', 'negociacao', 'contrato', true, false, true, false, true),
    ('prospecting', 'contrato', 'ganho', true, false, true, true, true),
    ('prospecting', 'ganho', 'perdido', true, false, false, false, true),
    ('prospecting', 'perdido', 'aguardando_assinatura', true, false, false, false, true),
    ('prospecting', 'aguardando_assinatura', 'contrato_assinado', true, false, false, false, true),
    ('base', 'proposta', 'negociacao', true, false, false, false, false),
    ('base', 'negociacao', 'contrato', true, false, false, false, false),
    ('base', 'contrato', 'ganho', true, false, false, false, false),
    ('base', 'ganho', 'perdido', true, false, false, false, false),
    ('base', 'perdido', 'aguardando_assinatura', true, false, false, false, false),
    ('base', 'aguardando_assinatura', 'contrato_assinado', true, false, false, false, false)
)
insert into public.pipeline_transition_rules (
  pipeline_id, from_stage_id, to_stage_id, confirmation_required,
  requires_core_matrix, requires_simulation, requires_full_approval, only_next_stage
)
select
  p.id, fs.id, ts.id, r.confirmation, r.requires_core,
  r.requires_simulation, r.requires_full_approval, r.only_next_stage
from rule_seed r
join public.pipelines p on p.code = r.pipeline_code
join public.pipeline_stages fs on fs.pipeline_id = p.id and fs.code = r.from_code
join public.pipeline_stages ts on ts.pipeline_id = p.id and ts.code = r.to_code
on conflict (pipeline_id, from_stage_id, to_stage_id) do update set
  confirmation_required = excluded.confirmation_required,
  requires_core_matrix = excluded.requires_core_matrix,
  requires_simulation = excluded.requires_simulation,
  requires_full_approval = excluded.requires_full_approval,
  only_next_stage = excluded.only_next_stage;

insert into public.mover_question_sets (version, name, effective_from)
values (1, 'MOVER v1', date '2026-01-01')
on conflict (version) do update set name = excluded.name;

with question_seed(code, category, question_text, display_order) as (
  values
    ('map_01', 'map', 'Qual sistema de ensino / material didático vocês usam hoje? Desde quando?', 10),
    ('map_02', 'map', 'Quando vence o contrato de vocês com a editora atual? Existe renovação automática?', 20),
    ('map_03', 'map', 'Quantos alunos a escola tem hoje, e como estão distribuídos por segmento (infantil, fundamental, médio)?', 30),
    ('map_04', 'map', 'A escola é independente ou faz parte de uma rede/mantenedora com outras unidades?', 40),
    ('obstacle_01', 'obstacle', 'O que te incomoda no material ou sistema que vocês usam hoje? Onde ele trava, o que falta?', 10),
    ('obstacle_02', 'obstacle', 'Como está a satisfação de pais, alunos e professores com o material atual?', 20),
    ('obstacle_03', 'obstacle', 'Vocês já perderam matrícula para uma escola concorrente por causa do material ou da proposta pedagógica?', 30),
    ('obstacle_04', 'obstacle', 'Como está a relação com o fornecedor atual — já tiveram problema de entrega, suporte, reajuste de preço?', 40),
    ('obstacle_05', 'obstacle', 'Existe pressão da mantenedora ou do comitê para reduzir custo ou melhorar resultado pedagógico este ano?', 50),
    ('validation_01', 'validation', 'Como a troca de material impactaria a captação de novos alunos na próxima matrícula?', 10),
    ('validation_02', 'validation', 'Qual efeito vocês esperam na rematrícula / redução de evasão se o material for atualizado?', 20),
    ('validation_03', 'validation', 'Como a receita do canal SM Direto (retributivo) ajudaria no orçamento da escola?', 30),
    ('validation_04', 'validation', 'Quanto a escola economizaria ou ganharia em eficiência com o produto, comparado ao custo de hoje?', 40),
    ('validation_05', 'validation', 'Como esse resultado ajudaria você a reportar para a mantenedora ou para o comitê?', 50),
    ('validation_06', 'validation', 'Que resultado pedagógico específico vocês querem melhorar — e de quanto para quanto?', 60),
    ('event_01', 'event', 'Até quando vocês precisam decidir para conseguir implementar o novo material a tempo do início do ano letivo?', 10),
    ('event_02', 'event', 'Existe uma reunião de comitê ou da mantenedora já marcada onde essa decisão precisa ser aprovada?', 20),
    ('event_03', 'event', 'Quando vence o contrato atual com a editora? Existe cláusula de renovação automática que force uma decisão antes?', 30),
    ('event_04', 'event', 'Há algum evento da escola que trava esse prazo?', 40),
    ('event_reconfirmation_01', 'event_reconfirmation', 'Além de você, quem mais precisa aprovar essa decisão?', 10),
    ('event_reconfirmation_02', 'event_reconfirmation', 'Quais critérios pesam mais na escolha entre fornecedores?', 20),
    ('event_reconfirmation_03', 'event_reconfirmation', 'Como foi o processo da última vez que vocês trocaram de material ou editora?', 30),
    ('event_reconfirmation_04', 'event_reconfirmation', 'Existe um processo formal de cotação com mais de um fornecedor rodando em paralelo?', 40),
    ('event_reconfirmation_05', 'event_reconfirmation', 'Qual é a política da escola ou da mantenedora para aprovar contratos acima de um determinado valor?', 50)
)
insert into public.mover_questions
  (question_set_id, code, category, question_text, display_order, is_required)
select qs.id, q.code, q.category, q.question_text, q.display_order, true
from question_seed q
join public.mover_question_sets qs on qs.version = 1
on conflict (question_set_id, code) do update set
  category = excluded.category,
  question_text = excluded.question_text,
  display_order = excluded.display_order,
  is_required = excluded.is_required;

insert into public.transition_rule_mover_categories (transition_rule_id, category, display_order)
select tr.id, required.category, required.display_order
from public.pipeline_transition_rules tr
join public.pipelines p on p.id = tr.pipeline_id and p.code = 'prospecting'
join public.pipeline_stages fs on fs.id = tr.from_stage_id
join public.pipeline_stages ts on ts.id = tr.to_stage_id
cross join lateral (
  values
    (case when fs.code = 'proposta' and ts.code = 'negociacao' then 'map' end, 10),
    (case when fs.code = 'proposta' and ts.code = 'negociacao' then 'obstacle' end, 20),
    (case when fs.code = 'negociacao' and ts.code = 'contrato' then 'validation' end, 10),
    (case when fs.code = 'contrato' and ts.code = 'ganho' then 'event' end, 10),
    (case when fs.code = 'ganho' and ts.code = 'perdido' then 'event_reconfirmation' end, 10)
) required(category, display_order)
where required.category is not null
on conflict do nothing;

-- Technical audit. Business histories remain in their dedicated append-only tables.
create table audit.change_log (
  id bigint generated always as identity primary key,
  schema_name text not null,
  table_name text not null,
  record_id text,
  operation text not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  actor_profile_id uuid,
  request_source text,
  correlation_id text,
  old_values jsonb,
  new_values jsonb,
  changed_at timestamptz not null default now()
);

create index change_log_record_idx
  on audit.change_log (schema_name, table_name, record_id, changed_at desc);
create index change_log_actor_idx
  on audit.change_log (actor_profile_id, changed_at desc);
create index change_log_changed_at_brin
  on audit.change_log using brin (changed_at);

create or replace function audit.capture_change()
returns trigger
language plpgsql
security definer
set search_path = audit, public, pg_temp
as $$
declare
  row_before jsonb;
  row_after jsonb;
  request_headers jsonb;
begin
  row_before := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  row_after := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;

  begin
    request_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    request_headers := '{}'::jsonb;
  end;

  insert into audit.change_log (
    schema_name, table_name, record_id, operation, actor_profile_id,
    request_source, correlation_id, old_values, new_values
  ) values (
    tg_table_schema,
    tg_table_name,
    coalesce(row_after ->> 'id', row_before ->> 'id'),
    tg_op,
    auth.uid(),
    coalesce(request_headers ->> 'x-client-info', request_headers ->> 'user-agent', 'database'),
    request_headers ->> 'x-request-id',
    row_before,
    row_after
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'profile_roles', 'consultants', 'consultant_territory_assignments',
    'networks', 'maintainers', 'schools', 'school_organization_assignments',
    'school_sales_assignments', 'school_addresses', 'contacts', 'school_contacts',
    'school_enrollment_snapshots', 'school_commercial_profiles', 'school_product_adoptions',
    'opportunities', 'opportunity_contexts', 'opportunity_contacts', 'opportunity_activities',
    'opportunity_notes', 'mover_answers', 'core_matrix_versions', 'core_matrix_rows',
    'core_matrix_row_years', 'simulations', 'approval_requests', 'proposals',
    'proposal_items', 'contracts', 'contract_items', 'documents'
  ] loop
    execute format(
      'create trigger %I_audit after insert or update or delete on public.%I for each row execute function audit.capture_change()',
      table_name, table_name
    );
  end loop;
end;
$$;

-- Integration boundary: idempotent inbox and transactional outbox.
create table integration.source_systems (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  direction text not null check (direction in ('inbound', 'outbound', 'bidirectional')),
  is_active boolean not null default true,
  configuration jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table integration.entity_mappings (
  id uuid primary key default gen_random_uuid(),
  source_system_id uuid not null references integration.source_systems(id),
  entity_type text not null,
  external_id text not null,
  internal_id uuid not null,
  external_version text,
  last_payload_hash text,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_system_id, entity_type, external_id),
  unique (source_system_id, entity_type, internal_id)
);

create table integration.inbox_events (
  id uuid primary key default gen_random_uuid(),
  source_system_id uuid not null references integration.source_systems(id),
  event_type text not null,
  idempotency_key text not null,
  payload jsonb not null,
  status text not null default 'received'
    check (status in ('received', 'processing', 'processed', 'failed', 'ignored')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error_message text,
  unique (source_system_id, idempotency_key)
);

create index inbox_events_processing_idx
  on integration.inbox_events (status, received_at)
  where status in ('received', 'failed');

create table integration.outbox_events (
  id uuid primary key default gen_random_uuid(),
  aggregate_type text not null,
  aggregate_id uuid not null,
  event_type text not null,
  payload jsonb not null,
  correlation_id text,
  status text not null default 'pending'
    check (status in ('pending', 'publishing', 'published', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  published_at timestamptz,
  last_error text
);

create index outbox_events_pending_idx
  on integration.outbox_events (available_at, created_at)
  where status in ('pending', 'failed');

create table integration.sync_runs (
  id uuid primary key default gen_random_uuid(),
  source_system_id uuid not null references integration.source_systems(id),
  direction text not null check (direction in ('inbound', 'outbound')),
  status text not null default 'running'
    check (status in ('running', 'completed', 'failed', 'cancelled')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  received_count integer not null default 0,
  processed_count integer not null default 0,
  failed_count integer not null default 0,
  metadata jsonb not null default '{}'::jsonb
);

create table integration.sync_errors (
  id uuid primary key default gen_random_uuid(),
  sync_run_id uuid not null references integration.sync_runs(id),
  inbox_event_id uuid references integration.inbox_events(id),
  outbox_event_id uuid references integration.outbox_events(id),
  entity_type text,
  entity_external_id text,
  error_code text,
  error_message text not null,
  error_detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Authorization helpers centralize the same hierarchy used by RLS and RPCs.
create or replace function public.has_role(required_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profile_roles pr
    join public.roles r on r.code = pr.role_code
    where pr.profile_id = auth.uid()
      and pr.valid_from <= current_date
      and (pr.valid_to is null or pr.valid_to >= current_date)
      and r.code = any(required_roles)
  );
$$;

create or replace function public.current_consultant_id()
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.id
  from public.consultants c
  where c.profile_id = auth.uid()
    and c.status = 'active'
  limit 1;
$$;

create or replace function public.can_access_school(target_school_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  actor_consultant_id uuid := public.current_consultant_id();
begin
  if auth.uid() is null then
    return false;
  end if;

  if public.has_role(array['national_manager', 'director', 'admin']) then
    return true;
  end if;

  if exists (
    select 1 from public.schools s
    where s.id = target_school_id and s.created_by = auth.uid()
  ) then
    return true;
  end if;

  if actor_consultant_id is null then
    return false;
  end if;

  if exists (
    with recursive team as (
      select actor_consultant_id as id
      union
      select c.id
      from public.consultants c
      join team t on c.manager_id = t.id
      where c.status = 'active'
    )
    select 1
    from public.school_sales_assignments ssa
    join team t on t.id = ssa.consultant_id
    where ssa.school_id = target_school_id
      and ssa.valid_from <= current_date
      and (ssa.valid_to is null or ssa.valid_to >= current_date)
  ) then
    return true;
  end if;

  if public.has_role(array['regional_manager']) and exists (
    select 1
    from public.school_sales_assignments school_assignment
    join public.territories school_territory on school_territory.id = school_assignment.territory_id
    join public.consultant_territory_assignments manager_assignment
      on manager_assignment.consultant_id = actor_consultant_id
     and manager_assignment.valid_from <= current_date
     and (manager_assignment.valid_to is null or manager_assignment.valid_to >= current_date)
    join public.territories manager_territory
      on manager_territory.id = manager_assignment.territory_id
     and manager_territory.region_id = school_territory.region_id
    where school_assignment.school_id = target_school_id
      and school_assignment.valid_from <= current_date
      and (school_assignment.valid_to is null or school_assignment.valid_to >= current_date)
  ) then
    return true;
  end if;

  return false;
end;
$$;

create or replace function public.can_access_opportunity(target_opportunity_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.opportunities o
    where o.id = target_opportunity_id
      and (
        public.can_access_school(o.school_id)
        or o.owner_consultant_id = public.current_consultant_id()
        or o.created_by = auth.uid()
      )
  );
$$;

create or replace function public.can_manage_master_data()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.has_role(array['director', 'admin']);
$$;

do $$
declare
  target record;
begin
  for target in
    select table_schema, table_name, column_name
    from information_schema.columns
    where table_schema = 'public'
      and column_name in ('created_by', 'updated_by')
  loop
    execute format(
      'alter table %I.%I alter column %I set default auth.uid()',
      target.table_schema, target.table_name, target.column_name
    );
  end loop;
end;
$$;

revoke all on function public.has_role(text[]) from public;
revoke all on function public.current_consultant_id() from public;
revoke all on function public.can_access_school(uuid) from public;
revoke all on function public.can_access_opportunity(uuid) from public;
revoke all on function public.can_manage_master_data() from public;
grant execute on function public.has_role(text[]) to authenticated, service_role;
grant execute on function public.current_consultant_id() to authenticated, service_role;
grant execute on function public.can_access_school(uuid) to authenticated, service_role;
grant execute on function public.can_access_opportunity(uuid) to authenticated, service_role;
grant execute on function public.can_manage_master_data() to authenticated, service_role;

-- Every public table is protected. No DELETE policy is created for commercial data.
do $$
declare
  table_name text;
begin
  for table_name in
    select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end;
$$;

-- Reference/master data is readable by signed-in users.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'roles', 'business_verticals', 'sales_regions', 'territories',
    'networks', 'maintainers', 'education_segments', 'products',
    'product_segment_eligibility', 'pipelines', 'pipeline_stages',
    'pipeline_transition_rules', 'transition_rule_mover_categories',
    'mover_question_sets', 'mover_questions', 'commercial_parameter_versions',
    'parameter_product_values', 'approval_tiers'
  ] loop
    execute format(
      'create policy %I_reference_read on public.%I for select to authenticated using (true)',
      table_name, table_name
    );
  end loop;
end;
$$;

create policy profiles_read on public.profiles
  for select to authenticated using (true);
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.has_role(array['admin']))
  with check (id = auth.uid() or public.has_role(array['admin']));

create policy profile_roles_read on public.profile_roles
  for select to authenticated
  using (profile_id = auth.uid() or public.has_role(array['national_manager', 'director', 'admin']));
create policy profile_roles_manage on public.profile_roles
  for insert to authenticated
  with check (public.has_role(array['admin']));
create policy profile_roles_update on public.profile_roles
  for update to authenticated
  using (public.has_role(array['admin']))
  with check (public.has_role(array['admin']));

create policy consultants_read on public.consultants
  for select to authenticated using (true);
create policy consultants_insert on public.consultants
  for insert to authenticated
  with check (public.has_role(array['national_manager', 'director', 'admin']));
create policy consultants_update on public.consultants
  for update to authenticated
  using (
    profile_id = auth.uid()
    or public.has_role(array['regional_manager', 'national_manager', 'director', 'admin'])
  )
  with check (
    profile_id = auth.uid()
    or public.has_role(array['regional_manager', 'national_manager', 'director', 'admin'])
  );

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'business_verticals', 'sales_regions', 'territories', 'networks', 'maintainers',
    'education_segments', 'products', 'product_segment_eligibility',
    'pipelines', 'pipeline_stages', 'pipeline_transition_rules',
    'transition_rule_mover_categories', 'mover_question_sets', 'mover_questions',
    'commercial_parameter_versions', 'parameter_product_values', 'approval_tiers'
  ] loop
    execute format(
      'create policy %I_master_insert on public.%I for insert to authenticated with check (public.can_manage_master_data())',
      table_name, table_name
    );
    execute format(
      'create policy %I_master_update on public.%I for update to authenticated using (public.can_manage_master_data()) with check (public.can_manage_master_data())',
      table_name, table_name
    );
  end loop;
end;
$$;

create policy consultant_territory_read on public.consultant_territory_assignments
  for select to authenticated using (true);
create policy consultant_territory_insert on public.consultant_territory_assignments
  for insert to authenticated
  with check (public.has_role(array['regional_manager', 'national_manager', 'director', 'admin']));
create policy consultant_territory_update on public.consultant_territory_assignments
  for update to authenticated
  using (public.has_role(array['regional_manager', 'national_manager', 'director', 'admin']))
  with check (public.has_role(array['regional_manager', 'national_manager', 'director', 'admin']));

create policy schools_read on public.schools
  for select to authenticated using (public.can_access_school(id));
create policy schools_insert on public.schools
  for insert to authenticated
  with check (auth.uid() is not null);
create policy schools_update on public.schools
  for update to authenticated
  using (public.can_access_school(id))
  with check (public.can_access_school(id));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'school_organization_assignments', 'school_addresses', 'school_contacts',
    'school_enrollment_snapshots', 'school_commercial_profiles', 'school_product_adoptions'
  ] loop
    execute format(
      'create policy %I_school_read on public.%I for select to authenticated using (public.can_access_school(school_id))',
      table_name, table_name
    );
    execute format(
      'create policy %I_school_insert on public.%I for insert to authenticated with check (public.can_access_school(school_id))',
      table_name, table_name
    );
    execute format(
      'create policy %I_school_update on public.%I for update to authenticated using (public.can_access_school(school_id)) with check (public.can_access_school(school_id))',
      table_name, table_name
    );
  end loop;
end;
$$;

create policy school_sales_read on public.school_sales_assignments
  for select to authenticated using (public.can_access_school(school_id));
create policy school_sales_insert on public.school_sales_assignments
  for insert to authenticated
  with check (
    public.can_access_school(school_id)
    or consultant_id = public.current_consultant_id()
    or public.has_role(array['regional_manager', 'national_manager', 'director', 'admin'])
  );
create policy school_sales_update on public.school_sales_assignments
  for update to authenticated
  using (
    public.can_access_school(school_id)
    or public.has_role(array['regional_manager', 'national_manager', 'director', 'admin'])
  )
  with check (
    public.can_access_school(school_id)
    or public.has_role(array['regional_manager', 'national_manager', 'director', 'admin'])
  );

create policy contacts_read on public.contacts
  for select to authenticated using (
    created_by = auth.uid()
    or public.has_role(array['national_manager', 'director', 'admin'])
    or exists (
      select 1 from public.school_contacts sc
      where sc.contact_id = contacts.id and public.can_access_school(sc.school_id)
    )
    or exists (
      select 1 from public.opportunity_contacts oc
      where oc.contact_id = contacts.id and public.can_access_opportunity(oc.opportunity_id)
    )
  );
create policy contacts_insert on public.contacts
  for insert to authenticated with check (auth.uid() is not null);
create policy contacts_update on public.contacts
  for update to authenticated
  using (
    created_by = auth.uid()
    or public.has_role(array['regional_manager', 'national_manager', 'director', 'admin'])
  )
  with check (
    created_by = auth.uid()
    or public.has_role(array['regional_manager', 'national_manager', 'director', 'admin'])
  );

create policy opportunities_read on public.opportunities
  for select to authenticated using (public.can_access_opportunity(id));
create policy opportunities_insert on public.opportunities
  for insert to authenticated
  with check (
    public.can_access_school(school_id)
    or owner_consultant_id = public.current_consultant_id()
    or created_by = auth.uid()
  );
create policy opportunities_update on public.opportunities
  for update to authenticated
  using (public.can_access_opportunity(id))
  with check (public.can_access_school(school_id));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'opportunity_contexts', 'opportunity_contacts', 'opportunity_stage_events',
    'opportunity_activities', 'opportunity_notes', 'mover_answers',
    'core_matrix_versions', 'simulations', 'approval_requests', 'proposals'
  ] loop
    execute format(
      'create policy %I_opportunity_read on public.%I for select to authenticated using (public.can_access_opportunity(opportunity_id))',
      table_name, table_name
    );
    execute format(
      'create policy %I_opportunity_insert on public.%I for insert to authenticated with check (public.can_access_opportunity(opportunity_id))',
      table_name, table_name
    );
  end loop;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'opportunity_contexts', 'opportunity_contacts', 'opportunity_activities',
    'opportunity_notes', 'mover_answers', 'core_matrix_versions',
    'simulations', 'approval_requests', 'proposals'
  ] loop
    execute format(
      'create policy %I_opportunity_update on public.%I for update to authenticated using (public.can_access_opportunity(opportunity_id)) with check (public.can_access_opportunity(opportunity_id))',
      table_name, table_name
    );
  end loop;
end;
$$;

create policy contracts_read on public.contracts
  for select to authenticated using (
    public.can_access_school(school_id)
    or (opportunity_id is not null and public.can_access_opportunity(opportunity_id))
  );
create policy contracts_insert on public.contracts
  for insert to authenticated with check (
    public.can_access_school(school_id)
    and (opportunity_id is null or public.can_access_opportunity(opportunity_id))
  );
create policy contracts_update on public.contracts
  for update to authenticated
  using (public.can_access_school(school_id))
  with check (public.can_access_school(school_id));

-- Policies for tables that inherit access through a parent.
create policy core_rows_access on public.core_matrix_rows
  for select to authenticated using (exists (
    select 1 from public.core_matrix_versions v
    where v.id = matrix_version_id and public.can_access_opportunity(v.opportunity_id)
  ));
create policy core_rows_insert on public.core_matrix_rows
  for insert to authenticated with check (exists (
    select 1 from public.core_matrix_versions v
    where v.id = matrix_version_id and public.can_access_opportunity(v.opportunity_id)
  ));

create policy core_years_access on public.core_matrix_row_years
  for select to authenticated using (exists (
    select 1 from public.core_matrix_rows r
    join public.core_matrix_versions v on v.id = r.matrix_version_id
    where r.id = core_row_id and public.can_access_opportunity(v.opportunity_id)
  ));
create policy core_years_insert on public.core_matrix_row_years
  for insert to authenticated with check (exists (
    select 1 from public.core_matrix_rows r
    join public.core_matrix_versions v on v.id = r.matrix_version_id
    where r.id = core_row_id and public.can_access_opportunity(v.opportunity_id)
  ));

do $$
declare
  table_name text;
  parent_clause text;
begin
  for table_name, parent_clause in
    select *
    from (values
      ('simulation_revisions', 'exists (select 1 from public.simulations s where s.id = simulation_id and public.can_access_opportunity(s.opportunity_id))'),
      ('simulation_series', 'exists (select 1 from public.simulation_revisions r join public.simulations s on s.id = r.simulation_id where r.id = simulation_revision_id and public.can_access_opportunity(s.opportunity_id))'),
      ('simulation_series_products', 'exists (select 1 from public.simulation_series ss join public.simulation_revisions r on r.id = ss.simulation_revision_id join public.simulations s on s.id = r.simulation_id where ss.id = simulation_series_id and public.can_access_opportunity(s.opportunity_id))'),
      ('simulation_product_years', 'exists (select 1 from public.simulation_series_products sp join public.simulation_series ss on ss.id = sp.simulation_series_id join public.simulation_revisions r on r.id = ss.simulation_revision_id join public.simulations s on s.id = r.simulation_id where sp.id = series_product_id and public.can_access_opportunity(s.opportunity_id))'),
      ('simulation_years', 'exists (select 1 from public.simulation_revisions r join public.simulations s on s.id = r.simulation_id where r.id = simulation_revision_id and public.can_access_opportunity(s.opportunity_id))'),
      ('simulation_ecommerce_settings', 'exists (select 1 from public.simulation_series ss join public.simulation_revisions r on r.id = ss.simulation_revision_id join public.simulations s on s.id = r.simulation_id where ss.id = simulation_series_id and public.can_access_opportunity(s.opportunity_id))'),
      ('simulation_bonus_items', 'exists (select 1 from public.simulation_series ss join public.simulation_revisions r on r.id = ss.simulation_revision_id join public.simulations s on s.id = r.simulation_id where ss.id = simulation_series_id and public.can_access_opportunity(s.opportunity_id))'),
      ('approval_events', 'exists (select 1 from public.approval_requests a where a.id = approval_request_id and public.can_access_opportunity(a.opportunity_id))'),
      ('proposal_items', 'exists (select 1 from public.proposals p where p.id = proposal_id and public.can_access_opportunity(p.opportunity_id))'),
      ('proposal_status_events', 'exists (select 1 from public.proposals p where p.id = proposal_id and public.can_access_opportunity(p.opportunity_id))'),
      ('contract_items', 'exists (select 1 from public.contracts c where c.id = contract_id and public.can_access_school(c.school_id))'),
      ('contract_status_events', 'exists (select 1 from public.contracts c where c.id = contract_id and public.can_access_school(c.school_id))'),
      ('proposal_documents', 'exists (select 1 from public.proposals p where p.id = proposal_id and public.can_access_opportunity(p.opportunity_id))'),
      ('contract_documents', 'exists (select 1 from public.contracts c where c.id = contract_id and public.can_access_school(c.school_id))')
    ) as policies(table_name, parent_clause)
  loop
    execute format(
      'create policy %I_parent_read on public.%I for select to authenticated using (%s)',
      table_name, table_name, parent_clause
    );
    execute format(
      'create policy %I_parent_insert on public.%I for insert to authenticated with check (%s)',
      table_name, table_name, parent_clause
    );
  end loop;
end;
$$;

create policy documents_read on public.documents
  for select to authenticated using (
    created_by = auth.uid()
    or public.has_role(array['national_manager', 'director', 'admin'])
    or exists (
      select 1
      from public.proposal_documents pd
      join public.proposals p on p.id = pd.proposal_id
      where pd.document_id = documents.id and public.can_access_opportunity(p.opportunity_id)
    )
    or exists (
      select 1
      from public.contract_documents cd
      join public.contracts c on c.id = cd.contract_id
      where cd.document_id = documents.id and public.can_access_school(c.school_id)
    )
  );
create policy documents_insert on public.documents
  for insert to authenticated with check (created_by = auth.uid() or created_by is null);

-- No direct client access to technical schemas.
revoke all on schema audit from public, anon, authenticated;
revoke all on all tables in schema audit from public, anon, authenticated;
revoke all on schema integration from public, anon, authenticated;
revoke all on all tables in schema integration from public, anon, authenticated;
grant usage on schema audit, integration to service_role;
grant all on all tables in schema audit, integration to service_role;
grant usage, select on all sequences in schema audit, integration to service_role;

grant usage on schema public to authenticated, service_role;
grant select, insert, update on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Private Storage bucket. Object access still obeys storage.objects RLS.
insert into storage.buckets (id, name, public, file_size_limit)
values ('commercial-documents', 'commercial-documents', false, 52428800)
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit;

create policy commercial_documents_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'commercial-documents'
    and (
      owner_id = auth.uid()::text
      or public.has_role(array['national_manager', 'director', 'admin'])
      or exists (
        select 1
        from public.documents document
        left join public.proposal_documents proposal_document
          on proposal_document.document_id = document.id
        left join public.proposals proposal on proposal.id = proposal_document.proposal_id
        left join public.contract_documents contract_document
          on contract_document.document_id = document.id
        left join public.contracts contract on contract.id = contract_document.contract_id
        where document.storage_bucket = storage.objects.bucket_id
          and document.storage_path = storage.objects.name
          and (
            (proposal.id is not null and public.can_access_opportunity(proposal.opportunity_id))
            or (contract.id is not null and public.can_access_school(contract.school_id))
          )
      )
    )
  );
create policy commercial_documents_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'commercial-documents' and owner_id = auth.uid()::text);
create policy commercial_documents_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'commercial-documents'
    and (owner_id = auth.uid()::text or public.can_manage_master_data())
  )
  with check (
    bucket_id = 'commercial-documents'
    and (owner_id = auth.uid()::text or public.can_manage_master_data())
  );
create policy commercial_documents_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'commercial-documents'
    and (owner_id = auth.uid()::text or public.can_manage_master_data())
  );

commit;
