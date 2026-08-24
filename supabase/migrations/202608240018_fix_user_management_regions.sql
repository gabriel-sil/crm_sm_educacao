begin;

-- A tabela atual de regiões já foi simplificada para nome e datas técnicas.
create or replace function public.listar_regioes_comerciais_gestao()
returns setof jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar regiões';
  end if;
  return query
  select jsonb_build_object(
    'id', regiao.id,
    'nome', regiao.nome,
    'criado_em', regiao.criado_em,
    'atualizado_em', regiao.atualizado_em
  )
  from public.regioes_comerciais regiao
  order by regiao.nome;
end;
$$;

create or replace function public.salvar_regiao_comercial_gestao(p_regiao jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item_id uuid := nullif(btrim(p_regiao ->> 'id'), '')::uuid;
  nome_regiao text := nullif(btrim(p_regiao ->> 'nome'), '');
  salvo public.regioes_comerciais%rowtype;
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then raise exception using errcode = '42501', message = 'Perfil ativo necessário'; end if;
  if nome_regiao is null then raise exception using errcode = '22023', message = 'Informe o nome da região'; end if;
  if item_id is null then
    insert into public.regioes_comerciais (nome) values (nome_regiao) returning * into salvo;
  else
    update public.regioes_comerciais set nome = nome_regiao where id = item_id returning * into salvo;
    if not found then raise exception using errcode = 'P0002', message = 'Região não encontrada'; end if;
  end if;
  return jsonb_build_object('id', salvo.id, 'nome', salvo.nome, 'criado_em', salvo.criado_em, 'atualizado_em', salvo.atualizado_em);
end;
$$;

revoke all on function public.listar_regioes_comerciais_gestao() from public;
revoke all on function public.salvar_regiao_comercial_gestao(jsonb) from public;
grant execute on function public.listar_regioes_comerciais_gestao() to authenticated;
grant execute on function public.salvar_regiao_comercial_gestao(jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;
