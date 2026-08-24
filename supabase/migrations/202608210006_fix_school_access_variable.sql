begin;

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

revoke all on function public.can_access_school(uuid) from public;
grant execute on function public.can_access_school(uuid) to authenticated, service_role;

commit;
