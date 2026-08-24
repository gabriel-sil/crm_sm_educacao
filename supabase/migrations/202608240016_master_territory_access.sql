begin;

-- APIs exclusivas da aba Territórios. Elas não alteram as políticas RLS
-- diretas usadas pelos demais fluxos comerciais.
create or replace function public.listar_territorios_cadastro_mestre(
  p_busca text default null,
  p_limite integer default 1000,
  p_deslocamento integer default 0
)
returns table(territorio jsonb, total_registros bigint)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  busca text := nullif(btrim(p_busca), '');
  limite integer := greatest(1, least(coalesce(p_limite, 1000), 1000));
  deslocamento integer := greatest(coalesce(p_deslocamento, 0), 0);
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para consultar territórios';
  end if;

  return query
  with filtrados as (
    select territorio_base.*, count(*) over() as total_registros
    from public.territorios_comerciais territorio_base
    join public.regioes_comerciais regiao on regiao.id = territorio_base.regiao_comercial_id
    join public.verticais_negocio vertical on vertical.id = territorio_base.vertical_negocio_id
    where busca is null
      or territorio_base.codigo ilike '%' || busca || '%'
      or territorio_base.nome ilike '%' || busca || '%'
      or regiao.nome ilike '%' || busca || '%'
      or vertical.vertical ilike '%' || busca || '%'
    order by territorio_base.nome, territorio_base.codigo, territorio_base.id
    limit limite offset deslocamento
  )
  select jsonb_build_object(
    'id', filtrados.id,
    'codigo', filtrados.codigo,
    'nome', filtrados.nome,
    'regiao_comercial_id', filtrados.regiao_comercial_id,
    'regiao_comercial', jsonb_build_object('id', regiao.id, 'nome', regiao.nome),
    'vertical_negocio_id', filtrados.vertical_negocio_id,
    'vertical_negocio', jsonb_build_object('id', vertical.id, 'vertical', vertical.vertical),
    'criado_em', filtrados.criado_em,
    'criado_por', case when filtrados.criado_por is null then null else jsonb_build_object('id', filtrados.criado_por, 'nome', perfil_criador.nome_completo) end,
    'atualizado_em', filtrados.atualizado_em,
    'atualizado_por', case when filtrados.atualizado_por is null then null else jsonb_build_object('id', filtrados.atualizado_por, 'nome', perfil_atualizador.nome_completo) end,
    'versao_registro', filtrados.versao_registro
  ), filtrados.total_registros
  from filtrados
  join public.regioes_comerciais regiao on regiao.id = filtrados.regiao_comercial_id
  join public.verticais_negocio vertical on vertical.id = filtrados.vertical_negocio_id
  left join public.perfis_usuarios perfil_criador on perfil_criador.id = filtrados.criado_por
  left join public.perfis_usuarios perfil_atualizador on perfil_atualizador.id = filtrados.atualizado_por;
end;
$$;

create or replace function public.salvar_cadastro_territorio_cadastro_mestre(p_territorio jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  territorio_atual public.territorios_comerciais%rowtype;
  territorio_salvo public.territorios_comerciais%rowtype;
  territorio_id uuid;
  v_id text := nullif(btrim(p_territorio ->> 'id'), '');
  v_codigo text := nullif(btrim(p_territorio ->> 'codigo'), '');
  v_nome text := nullif(btrim(p_territorio ->> 'nome'), '');
  v_regiao text := nullif(btrim(p_territorio ->> 'regiao_comercial_id'), '');
  v_vertical text := nullif(btrim(p_territorio ->> 'vertical_negocio_id'), '');
  regiao_id uuid;
  vertical_id uuid;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para salvar territórios';
  end if;
  if v_codigo is null then
    raise exception using errcode = '22023', message = 'Informe o código do território';
  end if;
  if v_nome is null then
    raise exception using errcode = '22023', message = 'Informe o nome do território';
  end if;
  if v_regiao is null then
    raise exception using errcode = '22023', message = 'Selecione a região comercial';
  end if;
  if v_vertical is null then
    raise exception using errcode = '22023', message = 'Selecione a vertical de negócio';
  end if;

  begin
    if v_id is not null then territorio_id := v_id::uuid; end if;
    regiao_id := v_regiao::uuid;
    vertical_id := v_vertical::uuid;
  exception when invalid_text_representation then
    raise exception using errcode = '22023', message = 'Identificadores de território, região e vertical devem ser válidos';
  end;

  if not exists (select 1 from public.regioes_comerciais where id = regiao_id) then
    raise exception using errcode = '23503', message = 'Região comercial inválida';
  end if;
  if not exists (select 1 from public.verticais_negocio where id = vertical_id) then
    raise exception using errcode = '23503', message = 'Vertical de negócio inválida';
  end if;
  if exists (
    select 1
    from public.territorios_comerciais
    where codigo = v_codigo
      and (territorio_id is null or id <> territorio_id)
  ) then
    raise exception using errcode = '23505', message = 'Já existe um território com este código';
  end if;

  if territorio_id is null then
    insert into public.territorios_comerciais (
      codigo, nome, regiao_comercial_id, vertical_negocio_id, criado_por, atualizado_por
    ) values (
      v_codigo, v_nome, regiao_id, vertical_id, auth.uid(), auth.uid()
    ) returning * into territorio_salvo;
  else
    select * into territorio_atual
    from public.territorios_comerciais
    where id = territorio_id
    for update;
    if not found then
      raise exception using errcode = 'P0002', message = 'Território não encontrado';
    end if;

    update public.territorios_comerciais
    set codigo = v_codigo,
        nome = v_nome,
        regiao_comercial_id = regiao_id,
        vertical_negocio_id = vertical_id,
        atualizado_por = auth.uid()
    where id = territorio_id
    returning * into territorio_salvo;
  end if;

  return (
    select jsonb_build_object(
      'id', territorio.id,
      'codigo', territorio.codigo,
      'nome', territorio.nome,
      'regiao_comercial_id', territorio.regiao_comercial_id,
      'regiao_comercial', jsonb_build_object('id', regiao.id, 'nome', regiao.nome),
      'vertical_negocio_id', territorio.vertical_negocio_id,
      'vertical_negocio', jsonb_build_object('id', vertical.id, 'vertical', vertical.vertical),
      'criado_em', territorio.criado_em,
      'criado_por', case when territorio.criado_por is null then null else jsonb_build_object('id', territorio.criado_por, 'nome', perfil_criador.nome_completo) end,
      'atualizado_em', territorio.atualizado_em,
      'atualizado_por', case when territorio.atualizado_por is null then null else jsonb_build_object('id', territorio.atualizado_por, 'nome', perfil_atualizador.nome_completo) end,
      'versao_registro', territorio.versao_registro
    )
    from public.territorios_comerciais territorio
    join public.regioes_comerciais regiao on regiao.id = territorio.regiao_comercial_id
    join public.verticais_negocio vertical on vertical.id = territorio.vertical_negocio_id
    left join public.perfis_usuarios perfil_criador on perfil_criador.id = territorio.criado_por
    left join public.perfis_usuarios perfil_atualizador on perfil_atualizador.id = territorio.atualizado_por
    where territorio.id = territorio_salvo.id
  );
end;
$$;

revoke all on function public.listar_territorios_cadastro_mestre(text, integer, integer) from public;
revoke all on function public.salvar_cadastro_territorio_cadastro_mestre(jsonb) from public;
grant execute on function public.listar_territorios_cadastro_mestre(text, integer, integer) to authenticated;
grant execute on function public.salvar_cadastro_territorio_cadastro_mestre(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
