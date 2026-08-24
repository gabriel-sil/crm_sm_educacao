begin;

create sequence public.opportunity_number_seq start with 1000;

create table public.pipelines (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  description text,
  display_order smallint not null unique,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create table public.pipeline_stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id),
  code text not null,
  name text not null,
  display_order smallint not null,
  color text not null,
  is_terminal boolean not null default false,
  outcome text check (outcome is null or outcome in ('won', 'lost')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  unique (pipeline_id, code),
  unique (pipeline_id, display_order),
  unique (id, pipeline_id)
);

create table public.pipeline_transition_rules (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id),
  from_stage_id uuid not null,
  to_stage_id uuid not null,
  requires_core_matrix boolean not null default false,
  requires_simulation boolean not null default false,
  requires_full_approval boolean not null default false,
  only_next_stage boolean not null default false,
  confirmation_required boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  unique (pipeline_id, from_stage_id, to_stage_id),
  foreign key (from_stage_id, pipeline_id) references public.pipeline_stages(id, pipeline_id),
  foreign key (to_stage_id, pipeline_id) references public.pipeline_stages(id, pipeline_id),
  constraint transition_different_stages check (from_stage_id <> to_stage_id)
);

create table public.transition_rule_mover_categories (
  transition_rule_id uuid not null references public.pipeline_transition_rules(id) on delete cascade,
  category text not null check (category in ('map', 'obstacle', 'validation', 'event', 'event_reconfirmation')),
  display_order smallint not null,
  primary key (transition_rule_id, category),
  unique (transition_rule_id, display_order)
);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  school_id uuid not null references public.schools(id),
  pipeline_id uuid not null references public.pipelines(id),
  stage_id uuid not null,
  owner_consultant_id uuid not null references public.consultants(id),
  source_opportunity_id uuid references public.opportunities(id) on delete restrict,
  copied_from_id uuid references public.opportunities(id) on delete restrict,
  opportunity_type text not null check (opportunity_type in ('renewal', 'expansion', 'cross_sell', 'new_sale')),
  title text not null,
  description text,
  amount numeric(14,2) not null default 0 check (amount >= 0),
  probability numeric(9,6) not null default 0 check (probability between 0 and 1),
  next_meeting_at timestamptz,
  expected_close_at timestamptz,
  closed_at timestamptz,
  transformed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  foreign key (stage_id, pipeline_id) references public.pipeline_stages(id, pipeline_id)
);

create index opportunities_pipeline_stage_idx on public.opportunities (pipeline_id, stage_id, expected_close_at desc) where archived_at is null;
create index opportunities_owner_stage_idx on public.opportunities (owner_consultant_id, stage_id, updated_at desc) where archived_at is null;
create index opportunities_school_idx on public.opportunities (school_id, created_at desc);
create index opportunities_source_idx on public.opportunities (source_opportunity_id) where source_opportunity_id is not null;
create index opportunities_number_trgm_idx on public.opportunities using gin (number extensions.gin_trgm_ops);
create index opportunities_title_trgm_idx on public.opportunities using gin (title extensions.gin_trgm_ops);

create table public.opportunity_contexts (
  opportunity_id uuid primary key references public.opportunities(id) on delete cascade,
  pains text,
  needs text,
  objective text,
  current_competitor text,
  commercial_deal_type text,
  contract_years smallint check (contract_years is null or contract_years between 1 and 10),
  exit_window text,
  commercial_strategy text,
  executive_summary text,
  observations text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create table public.opportunity_contacts (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  contact_id uuid not null references public.contacts(id),
  participation_role text,
  is_primary boolean not null default false,
  copied_from_id uuid references public.opportunity_contacts(id) on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  unique (opportunity_id, contact_id)
);

create unique index opportunity_primary_contact_uidx on public.opportunity_contacts (opportunity_id) where is_primary;

create table public.opportunity_stage_events (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id),
  from_stage_id uuid references public.pipeline_stages(id),
  to_stage_id uuid not null references public.pipeline_stages(id),
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);

create index opportunity_stage_events_timeline_idx on public.opportunity_stage_events (opportunity_id, changed_at desc);

create table public.opportunity_activities (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id),
  activity_type text not null check (activity_type in ('meeting', 'call', 'email', 'task', 'system', 'other')),
  title text not null,
  description text,
  occurred_at timestamptz not null,
  copied_from_id uuid references public.opportunity_activities(id) on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  archived_at timestamptz
);

create index opportunity_activities_timeline_idx on public.opportunity_activities (opportunity_id, occurred_at desc) where archived_at is null;

create table public.opportunity_notes (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id),
  body text not null check (length(trim(body)) > 0),
  archived_at timestamptz,
  copied_from_id uuid references public.opportunity_notes(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create index opportunity_notes_timeline_idx on public.opportunity_notes (opportunity_id, created_at desc) where archived_at is null;

create table public.mover_question_sets (
  id uuid primary key default gen_random_uuid(),
  version integer not null unique check (version > 0),
  name text not null,
  effective_from timestamptz not null default now(),
  retired_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  constraint mover_question_set_period check (retired_at is null or retired_at > effective_from)
);

create unique index mover_active_question_set_uidx on public.mover_question_sets ((true)) where retired_at is null;

create table public.mover_questions (
  id uuid primary key default gen_random_uuid(),
  question_set_id uuid not null references public.mover_question_sets(id),
  code text not null,
  category text not null check (category in ('map', 'obstacle', 'validation', 'event', 'event_reconfirmation')),
  display_order smallint not null,
  question_text text not null,
  max_length smallint not null default 400 check (max_length between 1 and 4000),
  is_required boolean not null default true,
  created_at timestamptz not null default now(),
  unique (question_set_id, code),
  unique (question_set_id, category, display_order)
);

create table public.mover_answers (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id),
  question_id uuid not null references public.mover_questions(id),
  answer_text text not null,
  answer_version integer not null default 1 check (answer_version > 0),
  copied_from_id uuid references public.mover_answers(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  unique (opportunity_id, question_id)
);

create index mover_answers_opportunity_idx on public.mover_answers (opportunity_id, question_id);

create table public.commercial_parameter_versions (
  id uuid primary key default gen_random_uuid(),
  version integer not null unique check (version > 0),
  campaign_year smallint not null check (campaign_year between 2000 and 2200),
  freight_base_rate numeric(9,6) not null check (freight_base_rate between 0 and 1),
  default_ecommerce_rate numeric(9,6) not null check (default_ecommerce_rate between 0 and 1),
  loss_rate numeric(9,6) not null check (loss_rate between 0 and 1),
  ga_rate numeric(9,6) not null check (ga_rate between 0 and 1),
  tax_rate numeric(9,6) not null check (tax_rate between 0 and 1),
  minimum_margin numeric(9,6) not null check (minimum_margin between -1 and 1),
  attention_margin numeric(9,6) not null check (attention_margin between -1 and 1),
  parameter_snapshot jsonb not null default '{}'::jsonb,
  effective_from timestamptz not null default now(),
  retired_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  constraint commercial_parameters_period check (retired_at is null or retired_at > effective_from)
);

create unique index commercial_parameters_active_uidx on public.commercial_parameter_versions ((true)) where retired_at is null;

create table public.parameter_product_values (
  parameter_version_id uuid not null references public.commercial_parameter_versions(id),
  product_id uuid not null references public.products(id),
  price numeric(14,2) not null check (price >= 0),
  unit_cost numeric(14,2) not null check (unit_cost >= 0),
  usage_curve numeric(12,6) not null default 1 check (usage_curve >= 0),
  is_active boolean not null default true,
  primary key (parameter_version_id, product_id)
);

create table public.approval_tiers (
  parameter_version_id uuid not null references public.commercial_parameter_versions(id),
  role_code text not null references public.roles(code),
  max_discount numeric(9,6) check (max_discount is null or max_discount between 0 and 1),
  is_enabled boolean not null default true,
  primary key (parameter_version_id, role_code)
);

create table public.core_matrix_versions (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id),
  version integer not null check (version > 0),
  source text not null check (source in ('migration', 'products', 'simulator')),
  source_simulation_revision_id uuid,
  is_current boolean not null default true,
  copied_from_id uuid references public.core_matrix_versions(id) on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  unique (opportunity_id, version)
);

create unique index core_matrix_current_uidx on public.core_matrix_versions (opportunity_id) where is_current;

create table public.core_matrix_rows (
  id uuid primary key default gen_random_uuid(),
  matrix_version_id uuid not null references public.core_matrix_versions(id) on delete cascade,
  segment_id uuid not null references public.education_segments(id),
  grade text not null,
  student_count integer not null check (student_count >= 0),
  core_product_id uuid references public.products(id),
  discipline_count smallint not null default 1 check (discipline_count > 0),
  display_order smallint not null,
  copied_from_id uuid references public.core_matrix_rows(id) on delete set null,
  unique (matrix_version_id, segment_id, grade),
  unique (matrix_version_id, display_order)
);

create table public.core_matrix_row_years (
  core_row_id uuid not null references public.core_matrix_rows(id) on delete cascade,
  contract_year smallint not null check (contract_year between 1 and 10),
  discount_rate numeric(9,6) not null default 0 check (discount_rate between 0 and 1),
  primary key (core_row_id, contract_year)
);

create table public.simulations (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id),
  name text not null,
  status text not null default 'draft' check (status in ('draft', 'saved', 'awaiting_approval', 'approved', 'proposal_generated', 'rejected')),
  current_revision integer not null default 0 check (current_revision >= 0),
  copied_from_id uuid references public.simulations(id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create index simulations_opportunity_idx on public.simulations (opportunity_id, updated_at desc) where archived_at is null;

create table public.simulation_revisions (
  id uuid primary key default gen_random_uuid(),
  simulation_id uuid not null references public.simulations(id),
  revision_number integer not null check (revision_number > 0),
  parameter_version_id uuid not null references public.commercial_parameter_versions(id),
  school_id uuid not null references public.schools(id),
  sale_model text not null check (sale_model in ('B2B', 'B2B2C')),
  contract_years smallint not null check (contract_years between 1 and 10),
  installments smallint not null check (installments > 0),
  competitor text,
  deal_type text,
  exit_window text,
  observations text,
  gross_revenue numeric(14,2) not null default 0,
  negotiated_revenue numeric(14,2) not null default 0,
  net_revenue numeric(14,2) not null default 0,
  contribution numeric(14,2) not null default 0,
  margin numeric(9,6) not null default 0,
  weighted_discount numeric(9,6) not null default 0,
  required_role_code text references public.roles(code),
  approval_required boolean not null default false,
  policy_health text check (policy_health is null or policy_health in ('healthy', 'attention', 'out_of_policy')),
  input_snapshot jsonb not null,
  result_snapshot jsonb not null,
  parameter_snapshot jsonb not null,
  audit_status text not null default 'complete' check (audit_status in ('complete', 'historical_parameters_unavailable')),
  copied_from_id uuid references public.simulation_revisions(id) on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  unique (simulation_id, revision_number)
);

alter table public.core_matrix_versions
  add constraint core_matrix_source_revision_fk foreign key (source_simulation_revision_id) references public.simulation_revisions(id) on delete set null;

create index simulation_revisions_simulation_idx on public.simulation_revisions (simulation_id, revision_number desc);

create table public.simulation_series (
  id uuid primary key default gen_random_uuid(),
  simulation_revision_id uuid not null references public.simulation_revisions(id) on delete cascade,
  segment_id uuid not null references public.education_segments(id),
  grade text not null,
  student_count integer not null check (student_count >= 0),
  discipline_count smallint not null default 1 check (discipline_count > 0),
  display_order smallint not null,
  copied_from_id uuid references public.simulation_series(id) on delete set null,
  unique (simulation_revision_id, segment_id, grade),
  unique (simulation_revision_id, display_order)
);

create table public.simulation_series_products (
  id uuid primary key default gen_random_uuid(),
  simulation_series_id uuid not null references public.simulation_series(id) on delete cascade,
  product_id uuid not null references public.products(id),
  product_kind text not null check (product_kind in ('core', 'complementary')),
  discount_origin text not null default 'manual' check (discount_origin in ('inherited', 'manual')),
  base_discount_rate numeric(9,6) not null default 0 check (base_discount_rate between 0 and 1),
  copied_from_id uuid references public.simulation_series_products(id) on delete set null,
  unique (simulation_series_id, product_id)
);

create unique index simulation_series_one_core_uidx on public.simulation_series_products (simulation_series_id) where product_kind = 'core';

create table public.simulation_product_years (
  series_product_id uuid not null references public.simulation_series_products(id) on delete cascade,
  contract_year smallint not null check (contract_year between 1 and 10),
  discount_rate numeric(9,6) not null default 0 check (discount_rate between 0 and 1),
  primary key (series_product_id, contract_year)
);

create table public.simulation_years (
  simulation_revision_id uuid not null references public.simulation_revisions(id) on delete cascade,
  contract_year smallint not null check (contract_year between 1 and 10),
  sponsorship numeric(14,2) not null default 0,
  sponsorship_payment_date date,
  freight_discount_rate numeric(9,6) not null default 0 check (freight_discount_rate between 0 and 1),
  gross_revenue numeric(14,2) not null default 0,
  discounts numeric(14,2) not null default 0,
  negotiated_revenue numeric(14,2) not null default 0,
  bonus numeric(14,2) not null default 0,
  freight numeric(14,2) not null default 0,
  ecommerce_revenue numeric(14,2) not null default 0,
  ecommerce_cost numeric(14,2) not null default 0,
  graphic_cost numeric(14,2) not null default 0,
  losses numeric(14,2) not null default 0,
  ga numeric(14,2) not null default 0,
  net_revenue numeric(14,2) not null default 0,
  ebitda numeric(14,2) not null default 0,
  taxes numeric(14,2) not null default 0,
  contribution numeric(14,2) not null default 0,
  margin numeric(9,6) not null default 0,
  primary key (simulation_revision_id, contract_year)
);

create table public.simulation_ecommerce_settings (
  simulation_series_id uuid primary key references public.simulation_series(id) on delete cascade,
  selling_price numeric(14,2) not null default 0 check (selling_price >= 0),
  markup_rate numeric(9,6) not null default 0,
  ecommerce_rate numeric(9,6) not null default 0 check (ecommerce_rate between 0 and 1),
  last_edited text not null check (last_edited in ('price', 'markup'))
);

create table public.simulation_bonus_items (
  simulation_series_id uuid primary key references public.simulation_series(id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0)
);

create table public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  simulation_revision_id uuid not null references public.simulation_revisions(id),
  opportunity_id uuid not null references public.opportunities(id),
  requested_by uuid references public.profiles(id) on delete set null,
  requested_role_code text not null references public.roles(code),
  required_role_code text not null references public.roles(code),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  justification text not null,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  copied_from_id uuid references public.approval_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  constraint approval_decision_consistency check (
    (status = 'pending' and decided_at is null) or
    (status <> 'pending')
  )
);

create unique index approval_one_pending_uidx on public.approval_requests (simulation_revision_id) where status = 'pending';
create index approval_queue_idx on public.approval_requests (required_role_code, status, created_at);

create table public.approval_events (
  id uuid primary key default gen_random_uuid(),
  approval_request_id uuid not null references public.approval_requests(id),
  event_type text not null check (event_type in ('requested', 'commented', 'approved', 'rejected', 'cancelled', 'core_synchronized')),
  author_profile_id uuid references public.profiles(id) on delete set null,
  author_role_code text references public.roles(code),
  event_text text,
  created_at timestamptz not null default now()
);

create index approval_events_timeline_idx on public.approval_events (approval_request_id, created_at);

create table public.proposals (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id),
  simulation_revision_id uuid references public.simulation_revisions(id),
  version integer not null check (version > 0),
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'adjustment_requested', 'rejected')),
  valid_until date,
  total_value numeric(14,2) not null default 0 check (total_value >= 0),
  payment_terms text,
  payment_conditions text,
  observations text,
  public_token uuid not null default gen_random_uuid() unique,
  customer_snapshot jsonb not null default '{}'::jsonb,
  public_content jsonb not null default '{}'::jsonb,
  copied_from_id uuid references public.proposals(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  unique (opportunity_id, version)
);

create index proposals_opportunity_idx on public.proposals (opportunity_id, version desc);

create table public.proposal_items (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  product_id uuid references public.products(id),
  product_name_snapshot text not null,
  segment text,
  quantity integer not null default 0 check (quantity >= 0),
  unit_value numeric(14,2) not null default 0,
  total_value numeric(14,2) not null default 0,
  discount_rate numeric(9,6) not null default 0 check (discount_rate between 0 and 1),
  description text,
  display_order smallint not null,
  unique (proposal_id, display_order)
);

create table public.proposal_status_events (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id),
  from_status text,
  to_status text not null,
  reason text,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);

create index proposal_status_timeline_idx on public.proposal_status_events (proposal_id, changed_at);

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  contract_number text not null unique,
  school_id uuid not null references public.schools(id),
  opportunity_id uuid references public.opportunities(id),
  signatory_contact_id uuid references public.contacts(id) on delete set null,
  title text not null,
  status text not null default 'active' check (status in ('draft', 'awaiting_signature', 'active', 'closed', 'renewal')),
  start_date date,
  end_date date,
  signed_at timestamptz,
  total_value numeric(14,2) not null default 0 check (total_value >= 0),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  constraint contracts_date_period check (end_date is null or start_date is null or end_date >= start_date)
);

create index contracts_school_idx on public.contracts (school_id, start_date desc);
create index contracts_opportunity_idx on public.contracts (opportunity_id) where opportunity_id is not null;

create table public.contract_items (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id) on delete cascade,
  product_id uuid references public.products(id),
  product_name_snapshot text not null,
  quantity integer not null default 0 check (quantity >= 0),
  unit_value numeric(14,2) not null default 0,
  total_value numeric(14,2) not null default 0,
  description text,
  display_order smallint not null,
  unique (contract_id, display_order)
);

create table public.contract_status_events (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts(id),
  from_status text,
  to_status text not null,
  reason text,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);

create index contract_status_timeline_idx on public.contract_status_events (contract_id, changed_at);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  storage_bucket text not null,
  storage_path text not null,
  original_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  sha256 text,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  unique (storage_bucket, storage_path),
  constraint documents_sha256_format check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$')
);

create table public.proposal_documents (
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  document_id uuid not null references public.documents(id),
  document_role text not null default 'proposal',
  primary key (proposal_id, document_id)
);

create table public.contract_documents (
  contract_id uuid not null references public.contracts(id) on delete cascade,
  document_id uuid not null references public.documents(id),
  document_role text not null default 'contract',
  primary key (contract_id, document_id)
);

create or replace function private.prevent_mutation()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  raise exception '% is append-only and cannot be changed', tg_table_name using errcode = '55000';
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'pipelines', 'pipeline_stages', 'opportunities', 'opportunity_contexts', 'opportunity_notes',
    'mover_answers', 'simulations', 'approval_requests', 'proposals', 'contracts'
  ] loop
    execute format('create trigger %I_touch before update on public.%I for each row execute function private.touch_row()', table_name, table_name);
  end loop;

  foreach table_name in array array[
    'opportunity_stage_events', 'approval_events', 'proposal_status_events', 'contract_status_events',
    'simulation_revisions', 'parameter_product_values', 'approval_tiers'
  ] loop
    execute format('create trigger %I_immutable before update or delete on public.%I for each row execute function private.prevent_mutation()', table_name, table_name);
  end loop;
end;
$$;

commit;
