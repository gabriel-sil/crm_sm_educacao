begin;

drop function if exists public.listar_papeis_acesso_gestao();
create function public.listar_papeis_acesso_gestao()
returns table(codigo text, nome text, nivel_hierarquia smallint, descricao text, criado_em timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar papéis';
  end if;
  return query
  select papel.codigo, papel.nome, papel.nivel_hierarquia, papel.descricao, papel.criado_em
  from public.papeis_acesso papel
  order by papel.nivel_hierarquia, papel.nome;
end;
$$;

drop function if exists public.listar_verticais_negocio_gestao();
create function public.listar_verticais_negocio_gestao()
returns table(id uuid, vertical text, criado_em timestamptz, atualizado_em timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar verticais';
  end if;
  return query
  select item.id, item.vertical, item.criado_em, item.atualizado_em
  from public.verticais_negocio item
  order by item.vertical;
end;
$$;

drop function if exists public.listar_regioes_comerciais_gestao();
create function public.listar_regioes_comerciais_gestao()
returns table(id uuid, nome text, criado_em timestamptz, atualizado_em timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar regiões';
  end if;
  return query
  select item.id, item.nome, item.criado_em, item.atualizado_em
  from public.regioes_comerciais item
  order by item.nome;
end;
$$;

revoke all on function public.listar_papeis_acesso_gestao() from public;
revoke all on function public.listar_verticais_negocio_gestao() from public;
revoke all on function public.listar_regioes_comerciais_gestao() from public;
grant execute on function public.listar_papeis_acesso_gestao() to authenticated;
grant execute on function public.listar_verticais_negocio_gestao() to authenticated;
grant execute on function public.listar_regioes_comerciais_gestao() to authenticated;

notify pgrst, 'reload schema';
commit;
