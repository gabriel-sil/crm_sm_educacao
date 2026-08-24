begin;

create schema if not exists audit;
create schema if not exists integration;
create schema if not exists private;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists pg_trgm with schema extensions;

revoke all on schema audit from public, anon, authenticated;
revoke all on schema integration from public, anon, authenticated;
revoke all on schema private from public, anon, authenticated;

create or replace function private.touch_row()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  new.row_version := old.row_version + 1;
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  business_email text not null,
  phone text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  constraint profiles_email_format check (business_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
);

create unique index profiles_business_email_uidx on public.profiles (lower(business_email));

create table public.roles (
  code text primary key,
  name text not null unique,
  hierarchy_rank smallint not null,
  description text,
  created_at timestamptz not null default now(),
  constraint roles_code_format check (code ~ '^[a-z][a-z0-9_]*$')
);

create table public.profile_roles (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role_code text not null references public.roles(code),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint profile_roles_valid_period check (valid_to is null or valid_to > valid_from),
  constraint profile_roles_no_overlap exclude using gist (
    profile_id with =,
    role_code with =,
    tstzrange(valid_from, coalesce(valid_to, 'infinity'::timestamptz), '[)') with &&
  )
);

create table public.business_verticals (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create table public.sales_regions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create table public.consultants (
  id uuid primary key default gen_random_uuid(),
  employee_code text not null unique,
  profile_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  job_title text not null,
  manager_id uuid references public.consultants(id) on delete set null,
  director_id uuid references public.consultants(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'inactive', 'leave')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  constraint consultants_email_format check (email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint consultants_not_own_manager check (manager_id is null or manager_id <> id),
  constraint consultants_not_own_director check (director_id is null or director_id <> id)
);

create unique index consultants_email_uidx on public.consultants (lower(email));

create table public.territories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  region_id uuid not null references public.sales_regions(id),
  vertical_id uuid not null references public.business_verticals(id),
  status text not null default 'active' check (status in ('active', 'inactive')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create table public.consultant_territory_assignments (
  id uuid primary key default gen_random_uuid(),
  consultant_id uuid not null references public.consultants(id),
  territory_id uuid not null references public.territories(id),
  is_primary boolean not null default false,
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  reason text,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint consultant_territory_valid_period check (valid_to is null or valid_to > valid_from),
  constraint consultant_territory_no_overlap exclude using gist (
    consultant_id with =,
    territory_id with =,
    tstzrange(valid_from, coalesce(valid_to, 'infinity'::timestamptz), '[)') with &&
  )
);

create unique index consultant_primary_territory_uidx
  on public.consultant_territory_assignments (consultant_id)
  where is_primary and valid_to is null;

create table public.networks (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  network_type text not null,
  congregation text,
  description text,
  observations text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create index networks_name_trgm_idx on public.networks using gin (name extensions.gin_trgm_ops);

create table public.maintainers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  network_id uuid not null references public.networks(id),
  name text not null,
  cnpj text,
  phone text,
  email text,
  observations text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  constraint maintainers_cnpj_format check (cnpj is null or cnpj ~ '^[0-9]{14}$')
);

create unique index maintainers_cnpj_uidx on public.maintainers (cnpj) where cnpj is not null;
create index maintainers_network_idx on public.maintainers (network_id, status);
create index maintainers_name_trgm_idx on public.maintainers using gin (name extensions.gin_trgm_ops);

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  school_code text not null unique,
  school_name text not null,
  legal_name text,
  trade_name text,
  cnpj text,
  sic_code text,
  mec_code text,
  segment text not null,
  size_label text,
  website text,
  account_status text not null default 'included' check (account_status in ('active_customer', 'inactive_customer', 'included', 'pending_deletion', 'pending_inactivation')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  constraint schools_cnpj_format check (cnpj is null or cnpj ~ '^[0-9]{14}$')
);

create unique index schools_cnpj_uidx on public.schools (cnpj) where cnpj is not null;
create unique index schools_sic_uidx on public.schools (sic_code) where sic_code is not null;
create unique index schools_mec_uidx on public.schools (mec_code) where mec_code is not null;
create index schools_name_trgm_idx on public.schools using gin (school_name extensions.gin_trgm_ops);
create index schools_active_idx on public.schools (account_status, updated_at desc) where archived_at is null;

create table public.school_organization_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id),
  network_id uuid references public.networks(id),
  maintainer_id uuid references public.maintainers(id),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  source text not null default 'crm',
  reason text,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  constraint school_org_valid_period check (valid_to is null or valid_to > valid_from),
  constraint school_org_has_parent check (maintainer_id is null or network_id is not null),
  constraint school_org_no_overlap exclude using gist (
    school_id with =,
    tstzrange(valid_from, coalesce(valid_to, 'infinity'::timestamptz), '[)') with &&
  )
);

create table public.school_sales_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id),
  territory_id uuid not null references public.territories(id),
  consultant_id uuid not null references public.consultants(id),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  reason text,
  source text not null default 'crm',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  constraint school_sales_valid_period check (valid_to is null or valid_to > valid_from),
  constraint school_sales_no_overlap exclude using gist (
    school_id with =,
    tstzrange(valid_from, coalesce(valid_to, 'infinity'::timestamptz), '[)') with &&
  )
);

create index school_sales_consultant_idx on public.school_sales_assignments (consultant_id, school_id) where valid_to is null;
create index school_sales_territory_idx on public.school_sales_assignments (territory_id, school_id) where valid_to is null;

create table public.school_addresses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id),
  address_type text not null default 'primary' check (address_type in ('primary', 'billing', 'shipping', 'other')),
  postal_code text,
  state_code char(2),
  city text,
  municipality_code text,
  street text,
  street_number text,
  complement text,
  neighborhood text,
  microregion text,
  mesoregion text,
  is_primary boolean not null default true,
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  constraint school_addresses_valid_period check (valid_to is null or valid_to > valid_from)
);

create unique index school_primary_address_uidx on public.school_addresses (school_id) where is_primary and valid_to is null;

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  job_title text,
  email text,
  phone text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1,
  constraint contacts_email_format check (email is null or email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
);

create index contacts_email_idx on public.contacts (lower(email)) where email is not null;
create index contacts_name_trgm_idx on public.contacts using gin (full_name extensions.gin_trgm_ops);

create table public.school_contacts (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id),
  contact_id uuid not null references public.contacts(id),
  relationship_role text,
  is_primary boolean not null default false,
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  constraint school_contacts_valid_period check (valid_to is null or valid_to > valid_from),
  constraint school_contact_no_overlap exclude using gist (
    school_id with =,
    contact_id with =,
    tstzrange(valid_from, coalesce(valid_to, 'infinity'::timestamptz), '[)') with &&
  )
);

create unique index school_primary_contact_uidx on public.school_contacts (school_id) where is_primary and valid_to is null;

create table public.education_segments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  display_order smallint not null unique,
  status text not null default 'active' check (status in ('active', 'inactive'))
);

create table public.school_enrollment_snapshots (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id),
  academic_year smallint not null check (academic_year between 2000 and 2200),
  segment_id uuid not null references public.education_segments(id),
  grade text,
  student_count integer not null check (student_count >= 0),
  measured_at timestamptz not null default now(),
  source text not null default 'crm',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null
);

create unique index school_enrollment_natural_uidx
  on public.school_enrollment_snapshots (school_id, academic_year, segment_id, coalesce(grade, ''));

create table public.school_commercial_profiles (
  school_id uuid primary key references public.schools(id),
  classification text check (classification in ('premium', 'intermediate', 'popular')),
  student_range text,
  commercial_score smallint check (commercial_score between 0 and 100),
  total_score smallint check (total_score between 0 and 100),
  potential text,
  province text,
  confession text check (confession is null or confession in ('catholic', 'secular')),
  is_network boolean,
  nec boolean,
  matrix_class char(1) check (matrix_class is null or matrix_class in ('A', 'B', 'C', 'D', 'E')),
  strategy text,
  mapped_opportunity boolean,
  ftd_opening boolean,
  ai_action_plan text,
  health_score smallint check (health_score between 0 and 100),
  relationship_temperature text,
  risk_signal text,
  growth_potential text,
  is_key_account boolean,
  portfolio_type text check (portfolio_type is null or portfolio_type in ('prospecting', 'base')),
  current_net_revenue numeric(14,2) check (current_net_revenue is null or current_net_revenue >= 0),
  sm_direct_activation numeric(14,2) check (sm_direct_activation is null or sm_direct_activation >= 0),
  ecos_experience boolean,
  bett_stand boolean,
  bett_sponsored boolean,
  pending_validation boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category text not null check (category in ('core', 'complementary')),
  subcategory text,
  product_line text,
  description text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  row_version bigint not null default 1
);

create index products_name_trgm_idx on public.products using gin (name extensions.gin_trgm_ops);

create table public.product_segment_eligibility (
  product_id uuid not null references public.products(id),
  segment_id uuid not null references public.education_segments(id),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  primary key (product_id, segment_id)
);

create table public.school_product_adoptions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id),
  product_id uuid not null references public.products(id),
  campaign_year smallint check (campaign_year between 2000 and 2200),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  source text not null default 'crm',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  constraint school_adoption_valid_period check (valid_to is null or valid_to > valid_from),
  constraint school_adoption_no_overlap exclude using gist (
    school_id with =,
    product_id with =,
    tstzrange(valid_from, coalesce(valid_to, 'infinity'::timestamptz), '[)') with &&
  )
);

create or replace function private.validate_school_organization_assignment()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  maintainer_network_id uuid;
begin
  if new.maintainer_id is null then
    return new;
  end if;
  select network_id into maintainer_network_id from public.maintainers where id = new.maintainer_id;
  if maintainer_network_id is distinct from new.network_id then
    raise exception 'Maintainer must belong to the selected network' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger validate_school_organization_assignment
before insert or update on public.school_organization_assignments
for each row execute function private.validate_school_organization_assignment();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, business_email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'business_verticals', 'sales_regions', 'consultants', 'territories',
    'networks', 'maintainers', 'schools', 'school_addresses', 'contacts',
    'school_commercial_profiles', 'products'
  ] loop
    execute format('create trigger %I_touch before update on public.%I for each row execute function private.touch_row()', table_name, table_name);
  end loop;
end;
$$;

commit;
