begin;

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
    select 1 from public.territorios_comerciais territorio
    where territorio.id = p_territorio_comercial_id and territorio.situacao = 'active'
  ) then
    raise exception using errcode = '23503', message = 'Território comercial inválido ou inativo';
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

notify pgrst, 'reload schema';

commit;
