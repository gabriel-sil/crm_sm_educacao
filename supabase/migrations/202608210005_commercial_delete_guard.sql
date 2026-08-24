begin;

-- Commercial records are archived or superseded. Physical deletion is reserved
-- for a future, formally approved retention/LGPD process.
create or replace function private.prevent_commercial_delete()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  raise exception 'Physical deletion is disabled for commercial table %', tg_table_name
    using errcode = '55000';
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'consultants', 'consultant_territory_assignments',
    'networks', 'maintainers', 'schools', 'school_organization_assignments',
    'school_sales_assignments', 'school_addresses', 'contacts', 'school_contacts',
    'school_enrollment_snapshots', 'school_commercial_profiles',
    'school_product_adoptions', 'products',
    'opportunities', 'opportunity_contexts', 'opportunity_contacts',
    'opportunity_stage_events', 'opportunity_activities', 'opportunity_notes',
    'mover_answers', 'core_matrix_versions', 'core_matrix_rows',
    'core_matrix_row_years', 'simulations', 'simulation_revisions',
    'simulation_series', 'simulation_series_products', 'simulation_product_years',
    'simulation_years', 'simulation_ecommerce_settings', 'simulation_bonus_items',
    'approval_requests', 'approval_events', 'proposals', 'proposal_items',
    'proposal_status_events', 'contracts', 'contract_items',
    'contract_status_events', 'documents', 'proposal_documents',
    'contract_documents', 'commercial_parameter_versions',
    'parameter_product_values', 'approval_tiers'
  ] loop
    execute format(
      'create trigger %I_no_physical_delete before delete on public.%I for each row execute function private.prevent_commercial_delete()',
      table_name,
      table_name
    );
  end loop;
end;
$$;

commit;
