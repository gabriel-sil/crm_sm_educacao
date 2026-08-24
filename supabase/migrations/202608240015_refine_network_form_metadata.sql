begin;

-- A aba Redes apresenta a rastreabilidade do registro, mantendo esses
-- metadados controlados exclusivamente pelo banco.
create or replace function public.listar_redes_cadastro_mestre(
  p_busca text default null,
  p_limite integer default 1000,
  p_deslocamento integer default 0
)
returns table(rede jsonb, total_registros bigint)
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
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para consultar redes';
  end if;

  return query
  with filtradas as (
    select rede_base.*, count(*) over() as total_registros
    from public.redes_ensino rede_base
    where busca is null
       or rede_base.codigo ilike '%' || busca || '%'
       or rede_base.nome ilike '%' || busca || '%'
       or rede_base.tipo_rede ilike '%' || busca || '%'
       or coalesce(rede_base.congregacao, '') ilike '%' || busca || '%'
    order by rede_base.nome, rede_base.codigo, rede_base.id
    limit limite offset deslocamento
  )
  select jsonb_build_object(
    'id', filtradas.id,
    'codigo', filtradas.codigo,
    'nome', filtradas.nome,
    'tipo_rede', filtradas.tipo_rede,
    'congregacao', filtradas.congregacao,
    'descricao', filtradas.descricao,
    'observacoes', filtradas.observacoes,
    'situacao', filtradas.situacao,
    'arquivado_em', filtradas.arquivado_em,
    'codigo_municipio', filtradas.codigo_municipio,
    'complemento', filtradas.complemento,
    'microrregiao', filtradas.microrregiao,
    'mesorregiao', filtradas.mesorregiao,
    'criado_em', filtradas.criado_em,
    'criado_por', case when filtradas.criado_por is null then null else jsonb_build_object('id', filtradas.criado_por, 'nome', perfil_criador.nome_completo) end,
    'atualizado_em', filtradas.atualizado_em,
    'atualizado_por', case when filtradas.atualizado_por is null then null else jsonb_build_object('id', filtradas.atualizado_por, 'nome', perfil_atualizador.nome_completo) end,
    'versao_registro', filtradas.versao_registro
  ), filtradas.total_registros
  from filtradas
  left join public.perfis_usuarios perfil_criador on perfil_criador.id = filtradas.criado_por
  left join public.perfis_usuarios perfil_atualizador on perfil_atualizador.id = filtradas.atualizado_por;
end;
$$;

create or replace function public.salvar_cadastro_rede_cadastro_mestre(p_rede jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  rede_atual public.redes_ensino%rowtype;
  rede_salva public.redes_ensino%rowtype;
  rede_id uuid := nullif(btrim(p_rede ->> 'id'), '')::uuid;
  v_codigo text := nullif(btrim(p_rede ->> 'codigo'), '');
  v_nome text := nullif(btrim(p_rede ->> 'nome'), '');
  v_tipo_rede text := nullif(btrim(p_rede ->> 'tipo_rede'), '');
  v_situacao text;
  v_independente boolean := false;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para salvar redes';
  end if;
  if v_codigo is null then
    raise exception using errcode = '22023', message = 'Informe o código da rede';
  end if;
  if v_nome is null then
    raise exception using errcode = '22023', message = 'Informe o nome da rede';
  end if;
  if v_tipo_rede is null then
    raise exception using errcode = '22023', message = 'Informe o tipo da rede';
  end if;

  if rede_id is not null then
    select * into rede_atual from public.redes_ensino where id = rede_id for update;
    if not found then
      raise exception using errcode = 'P0002', message = 'Rede não encontrada';
    end if;
    v_situacao := rede_atual.situacao;
    v_independente := lower(rede_atual.nome) = 'independente' and lower(rede_atual.tipo_rede) = 'independente';
    if v_independente and (
      v_codigo is distinct from rede_atual.codigo
      or v_nome is distinct from rede_atual.nome
      or v_tipo_rede is distinct from rede_atual.tipo_rede
    ) then
      raise exception using errcode = '42501', message = 'A rede técnica Independente não pode ter sua identidade alterada';
    end if;

    update public.redes_ensino
    set codigo = v_codigo,
        nome = v_nome,
        tipo_rede = v_tipo_rede,
        congregacao = nullif(btrim(p_rede ->> 'congregacao'), ''),
        descricao = nullif(btrim(p_rede ->> 'descricao'), ''),
        observacoes = nullif(btrim(p_rede ->> 'observacoes'), ''),
        situacao = v_situacao,
        codigo_municipio = nullif(btrim(p_rede ->> 'codigo_municipio'), ''),
        complemento = nullif(btrim(p_rede ->> 'complemento'), ''),
        microrregiao = nullif(btrim(p_rede ->> 'microrregiao'), ''),
        mesorregiao = nullif(btrim(p_rede ->> 'mesorregiao'), ''),
        atualizado_por = auth.uid()
    where id = rede_id
    returning * into rede_salva;
  else
    if lower(v_nome) = 'independente' and lower(v_tipo_rede) = 'independente' then
      raise exception using errcode = '23505', message = 'A rede técnica Independente já é reservada pelo sistema';
    end if;
    v_situacao := 'active';

    insert into public.redes_ensino (
      codigo, nome, tipo_rede, congregacao, descricao, observacoes, situacao,
      codigo_municipio, complemento, microrregiao, mesorregiao, criado_por, atualizado_por
    ) values (
      v_codigo, v_nome, v_tipo_rede, nullif(btrim(p_rede ->> 'congregacao'), ''),
      nullif(btrim(p_rede ->> 'descricao'), ''), nullif(btrim(p_rede ->> 'observacoes'), ''), v_situacao,
      nullif(btrim(p_rede ->> 'codigo_municipio'), ''), nullif(btrim(p_rede ->> 'complemento'), ''),
      nullif(btrim(p_rede ->> 'microrregiao'), ''), nullif(btrim(p_rede ->> 'mesorregiao'), ''), auth.uid(), auth.uid()
    ) returning * into rede_salva;
  end if;

  return (
    select jsonb_build_object(
      'id', rede_salva.id,
      'codigo', rede_salva.codigo,
      'nome', rede_salva.nome,
      'tipo_rede', rede_salva.tipo_rede,
      'congregacao', rede_salva.congregacao,
      'descricao', rede_salva.descricao,
      'observacoes', rede_salva.observacoes,
      'situacao', rede_salva.situacao,
      'arquivado_em', rede_salva.arquivado_em,
      'codigo_municipio', rede_salva.codigo_municipio,
      'complemento', rede_salva.complemento,
      'microrregiao', rede_salva.microrregiao,
      'mesorregiao', rede_salva.mesorregiao,
      'criado_em', rede_salva.criado_em,
      'criado_por', case when rede_salva.criado_por is null then null else jsonb_build_object('id', rede_salva.criado_por, 'nome', perfil_criador.nome_completo) end,
      'atualizado_em', rede_salva.atualizado_em,
      'atualizado_por', case when rede_salva.atualizado_por is null then null else jsonb_build_object('id', rede_salva.atualizado_por, 'nome', perfil_atualizador.nome_completo) end,
      'versao_registro', rede_salva.versao_registro
    )
    from public.redes_ensino rede
    left join public.perfis_usuarios perfil_criador on perfil_criador.id = rede_salva.criado_por
    left join public.perfis_usuarios perfil_atualizador on perfil_atualizador.id = rede_salva.atualizado_por
    where rede.id = rede_salva.id
  );
end;
$$;

notify pgrst, 'reload schema';

commit;
