begin;

-- APIs exclusivas do cadastro mestre. Elas não alteram as políticas RLS que
-- sustentam os demais fluxos comerciais, mas permitem que a tela de Escolas
-- trabalhe com todo o cadastro para qualquer sessão autenticada.
create or replace function public.listar_escolas_cadastro_mestre(
  p_busca text default null,
  p_limite integer default 1000,
  p_deslocamento integer default 0
)
returns table(escola jsonb, total_registros bigint)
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
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para consultar escolas';
  end if;

  return query
  with filtradas as (
    select escola_base.*,
      count(*) over() as total_registros
    from public.escolas escola_base
    where busca is null
       or escola_base.nome_escola ilike '%' || busca || '%'
       or escola_base.nome_fantasia ilike '%' || busca || '%'
       or escola_base.razao_social ilike '%' || busca || '%'
       or regexp_replace(coalesce(escola_base.cnpj, ''), '\D', '', 'g') like regexp_replace(busca, '\D', '', 'g') || '%'
    order by escola_base.nome_fantasia nulls last, escola_base.nome_escola, escola_base.id
    limit limite offset deslocamento
  )
  select jsonb_build_object(
    'id', escola_base.id,
    'codigo_escola', escola_base.codigo_escola,
    'nome_escola', escola_base.nome_escola,
    'razao_social', escola_base.razao_social,
    'nome_fantasia', escola_base.nome_fantasia,
    'cnpj', escola_base.cnpj,
    'codigo_sic', escola_base.codigo_sic,
    'codigo_mec', escola_base.codigo_mec,
    'segmento', escola_base.segmento,
    'porte', escola_base.porte,
    'site', escola_base.site,
    'situacao_cadastro', escola_base.situacao_cadastro,
    'arquivado_em', escola_base.arquivado_em,
    'perfil_comercial', to_jsonb(perfil_comercial) - 'escola_id',
    'endereco_principal', (
      select to_jsonb(endereco) - 'escola_id'
      from public.enderecos_escolas endereco
      where endereco.escola_id = escola_base.id and endereco.tipo_endereco = 'primary'
      order by endereco.criado_em desc
      limit 1
    ),
    'organizacao', jsonb_build_object('network', to_jsonb(rede)),
    'vinculo_comercial', (
      select jsonb_build_object(
        'consultant', to_jsonb(consultor),
        'territory', jsonb_build_object(
          'id', territorio.id,
          'codigo', territorio.codigo,
          'nome', territorio.nome,
          'regiao_comercial_id', territorio.regiao_comercial_id,
          'vertical_negocio_id', territorio.vertical_negocio_id
        ),
        'valid_from', vinculo.inicio_vigencia
      )
      from public.vinculos_comerciais_escolas vinculo
      join public.perfis_usuarios consultor on consultor.id = vinculo.consultor_id
      join public.territorios_comerciais territorio on territorio.id = vinculo.territorio_comercial_id
      where vinculo.escola_id = escola_base.id
        and vinculo.inicio_vigencia <= now()
        and (vinculo.fim_vigencia is null or vinculo.fim_vigencia > now())
      order by vinculo.inicio_vigencia desc
      limit 1
    ),
    'matriculas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'academic_year', matricula.ano_letivo,
        'segment_code', segmento.codigo,
        'segment_name', segmento.nome,
        'grade', matricula.serie,
        'student_count', matricula.quantidade_alunos,
        'measured_at', matricula.medido_em
      ) order by matricula.ano_letivo desc, segmento.ordem_exibicao, matricula.serie)
      from public.historico_matriculas_escolas matricula
      join public.segmentos_ensino segmento on segmento.id = matricula.segmento_ensino_id
      where matricula.escola_id = escola_base.id
    ), '[]'::jsonb),
    'contatos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'contact', to_jsonb(contato) - array['escola_id', 'papel_relacionamento', 'principal', 'inicio_vigencia', 'fim_vigencia'],
        'relationship_role', contato.papel_relacionamento,
        'is_primary', contato.principal,
        'valid_from', contato.inicio_vigencia,
        'valid_to', contato.fim_vigencia
      ) order by contato.principal desc, contato.nome_completo)
      from public.contatos contato
      where contato.escola_id = escola_base.id
        and contato.arquivado_em is null
        and contato.inicio_vigencia <= now()
        and (contato.fim_vigencia is null or contato.fim_vigencia > now())
    ), '[]'::jsonb),
    'quantidade_oportunidades', (
      select count(*)::integer from public.oportunidades oportunidade
      where oportunidade.escola_id = escola_base.id and oportunidade.arquivado_em is null
    ),
    'valor_pipeline', (
      select coalesce(sum(oportunidade.valor), 0) from public.oportunidades oportunidade
      where oportunidade.escola_id = escola_base.id and oportunidade.arquivado_em is null
    ),
    'criado_em', escola_base.criado_em,
    'atualizado_em', escola_base.atualizado_em
  ), escola_base.total_registros
  from filtradas escola_base
  join public.redes_ensino rede on rede.id = escola_base.rede_ensino_id
  left join public.perfis_comerciais_escolas perfil_comercial on perfil_comercial.escola_id = escola_base.id;
end;
$$;

create or replace function public.salvar_cadastro_escola_cadastro_mestre(p_cadastro jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dados_escola jsonb := coalesce(p_cadastro -> 'escola', '{}'::jsonb);
  dados_rede jsonb := p_cadastro -> 'rede';
  dados_endereco jsonb := p_cadastro -> 'endereco';
  dados_perfil jsonb := coalesce(p_cadastro -> 'perfil_comercial', '{}'::jsonb);
  dados_contato jsonb := p_cadastro -> 'contato';
  dados_vinculo jsonb := coalesce(p_cadastro -> 'vinculo_comercial', '{}'::jsonb);
  v_escola_id uuid := coalesce(nullif(dados_escola ->> 'id', '')::uuid, gen_random_uuid());
  rede_id uuid := nullif(dados_escola ->> 'rede_ensino_id', '')::uuid;
  territorio_id uuid := nullif(dados_vinculo ->> 'territorio_comercial_id', '')::uuid;
  consultor_id uuid := nullif(dados_vinculo ->> 'consultor_id', '')::uuid;
  endereco_id uuid;
  contato_id uuid;
  codigo_escola text;
  ano_letivo integer := coalesce(nullif(p_cadastro ->> 'ano_letivo', '')::integer, extract(year from current_date)::integer);
  matricula jsonb;
  segmento_id uuid;
  quantidade integer;
  total_alunos integer := 0;
  vinculo_atual public.vinculos_comerciais_escolas%rowtype;
  retorno jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para salvar a escola';
  end if;
  if rede_id is null or territorio_id is null or consultor_id is null then
    raise exception using errcode = '23502', message = 'Rede, território e consultor são necessários para salvar a escola';
  end if;
  if not exists (select 1 from public.redes_ensino where id = rede_id) then
    raise exception using errcode = '23503', message = 'Rede de ensino inválida';
  end if;
  if not exists (select 1 from public.territorios_comerciais where id = territorio_id) then
    raise exception using errcode = '23503', message = 'Território comercial inválido';
  end if;
  if not exists (
    select 1 from public.perfis_usuarios
    where id = consultor_id and ativo and situacao_comercial = 'active' and matricula_funcional is not null
  ) then
    raise exception using errcode = '23503', message = 'Consultor inválido ou inativo';
  end if;

  if dados_rede is not null then
    if not public.pode_gerenciar_dados_mestres() then
      raise exception using errcode = '42501', message = 'Somente Diretoria ou Administrador pode alterar dados compartilhados da rede';
    end if;
    update public.redes_ensino
    set codigo_municipio = nullif(btrim(dados_rede ->> 'codigo_municipio'), ''),
        complemento = nullif(btrim(dados_rede ->> 'complemento'), ''),
        microrregiao = nullif(btrim(dados_rede ->> 'microrregiao'), ''),
        mesorregiao = nullif(btrim(dados_rede ->> 'mesorregiao'), '')
    where id = rede_id;
  end if;

  codigo_escola := coalesce(nullif(btrim(dados_escola ->> 'codigo_escola'), ''), 'ESC-' || upper(substr(replace(v_escola_id::text, '-', ''), 1, 8)));
  for matricula in select value from jsonb_array_elements(coalesce(p_cadastro -> 'matriculas', '[]'::jsonb)) loop
    quantidade := coalesce(nullif(matricula ->> 'quantidade_alunos', '')::integer, 0);
    if quantidade < 0 then raise exception using errcode = '23514', message = 'A quantidade de alunos não pode ser negativa'; end if;
    total_alunos := total_alunos + quantidade;
  end loop;

  insert into public.escolas (
    id, codigo_escola, nome_escola, razao_social, nome_fantasia, cnpj, codigo_sic, codigo_mec,
    segmento, porte, site, situacao_cadastro, rede_ensino_id, quantidade_alunos, criado_por, atualizado_por
  ) values (
    v_escola_id, codigo_escola, coalesce(dados_escola ->> 'nome_escola', ''), coalesce(dados_escola ->> 'razao_social', ''),
    coalesce(dados_escola ->> 'nome_fantasia', ''), nullif(regexp_replace(coalesce(dados_escola ->> 'cnpj', ''), '\D', '', 'g'), ''),
    nullif(btrim(dados_escola ->> 'codigo_sic'), ''), nullif(btrim(dados_escola ->> 'codigo_mec'), ''),
    coalesce(dados_escola ->> 'segmento', ''), nullif(btrim(dados_escola ->> 'porte'), ''), nullif(btrim(dados_escola ->> 'site'), ''),
    coalesce(nullif(dados_escola ->> 'situacao_cadastro', ''), 'included'), rede_id, total_alunos, auth.uid(), auth.uid()
  ) on conflict (id) do update set
    codigo_escola = excluded.codigo_escola, nome_escola = excluded.nome_escola, razao_social = excluded.razao_social,
    nome_fantasia = excluded.nome_fantasia, cnpj = excluded.cnpj, codigo_sic = excluded.codigo_sic,
    codigo_mec = excluded.codigo_mec, segmento = excluded.segmento, porte = excluded.porte, site = excluded.site,
    situacao_cadastro = excluded.situacao_cadastro, rede_ensino_id = excluded.rede_ensino_id,
    quantidade_alunos = excluded.quantidade_alunos, atualizado_por = auth.uid();

  select vinculo.* into vinculo_atual from public.vinculos_comerciais_escolas vinculo
  where vinculo.escola_id = v_escola_id and vinculo.fim_vigencia is null
  order by vinculo.inicio_vigencia desc limit 1 for update;
  if found and (vinculo_atual.territorio_comercial_id <> territorio_id or vinculo_atual.consultor_id <> consultor_id) then
    update public.vinculos_comerciais_escolas set fim_vigencia = clock_timestamp(), motivo = coalesce(nullif(btrim(dados_vinculo ->> 'motivo'), ''), motivo)
    where id = vinculo_atual.id;
  end if;
  if not found or vinculo_atual.territorio_comercial_id <> territorio_id or vinculo_atual.consultor_id <> consultor_id then
    insert into public.vinculos_comerciais_escolas (
      escola_id, territorio_comercial_id, consultor_id, inicio_vigencia, motivo, origem, criado_por
    ) values (
      v_escola_id, territorio_id, consultor_id, clock_timestamp(),
      coalesce(nullif(btrim(dados_vinculo ->> 'motivo'), ''), 'Atualização no cadastro da escola'), 'crm', auth.uid()
    );
  end if;

  if dados_endereco is not null then
    endereco_id := coalesce(nullif(dados_endereco ->> 'id', '')::uuid, gen_random_uuid());
    insert into public.enderecos_escolas (
      id, escola_id, tipo_endereco, cep, uf, municipio, logradouro, numero_logradouro, bairro, criado_por, atualizado_por
    ) values (
      endereco_id, v_escola_id, 'primary', nullif(btrim(dados_endereco ->> 'cep'), ''), nullif(upper(btrim(dados_endereco ->> 'uf')), ''),
      nullif(btrim(dados_endereco ->> 'municipio'), ''), nullif(btrim(dados_endereco ->> 'logradouro'), ''),
      nullif(btrim(dados_endereco ->> 'numero_logradouro'), ''), nullif(btrim(dados_endereco ->> 'bairro'), ''), auth.uid(), auth.uid()
    ) on conflict (id) do update set
      escola_id = excluded.escola_id, tipo_endereco = excluded.tipo_endereco, cep = excluded.cep, uf = excluded.uf,
      municipio = excluded.municipio, logradouro = excluded.logradouro, numero_logradouro = excluded.numero_logradouro,
      bairro = excluded.bairro, atualizado_por = auth.uid();
  end if;

  insert into public.perfis_comerciais_escolas (
    escola_id, classificacao, faixa_alunos, pontuacao_comercial, pontuacao_total, potencial, criado_por, atualizado_por
  ) values (
    v_escola_id, nullif(dados_perfil ->> 'classificacao', ''), nullif(btrim(dados_perfil ->> 'faixa_alunos'), ''),
    coalesce(nullif(dados_perfil ->> 'pontuacao_comercial', '')::integer, 0),
    coalesce(nullif(dados_perfil ->> 'pontuacao_total', '')::integer, 0), nullif(btrim(dados_perfil ->> 'potencial'), ''), auth.uid(), auth.uid()
  ) on conflict (escola_id) do update set
    classificacao = excluded.classificacao, faixa_alunos = excluded.faixa_alunos,
    pontuacao_comercial = excluded.pontuacao_comercial, pontuacao_total = excluded.pontuacao_total,
    potencial = excluded.potencial, atualizado_por = auth.uid();

  for matricula in select value from jsonb_array_elements(coalesce(p_cadastro -> 'matriculas', '[]'::jsonb)) loop
    select id into segmento_id from public.segmentos_ensino where codigo = matricula ->> 'codigo_segmento' and situacao = 'active';
    if segmento_id is null then raise exception using errcode = '23503', message = format('Segmento de ensino inválido: %s', matricula ->> 'codigo_segmento'); end if;
    quantidade := coalesce(nullif(matricula ->> 'quantidade_alunos', '')::integer, 0);
    insert into public.historico_matriculas_escolas (
      escola_id, ano_letivo, segmento_ensino_id, serie, quantidade_alunos, medido_em, origem, criado_por
    ) values (v_escola_id, ano_letivo, segmento_id, null, quantidade, now(), 'crm', auth.uid())
    on conflict (escola_id, ano_letivo, segmento_ensino_id, (coalesce(serie, ''))) do update set
      quantidade_alunos = excluded.quantidade_alunos, medido_em = excluded.medido_em, origem = excluded.origem;
  end loop;

  if dados_contato is not null then
    contato_id := coalesce(nullif(dados_contato ->> 'id', '')::uuid, gen_random_uuid());
    insert into public.contatos (
      id, escola_id, nome_completo, cargo, papel_relacionamento, telefone, email, principal,
      inicio_vigencia, fim_vigencia, criado_por, atualizado_por
    ) values (
      contato_id, v_escola_id, coalesce(dados_contato ->> 'nome_completo', ''), nullif(btrim(dados_contato ->> 'cargo'), ''),
      nullif(btrim(dados_contato ->> 'papel_relacionamento'), ''), nullif(btrim(dados_contato ->> 'telefone'), ''),
      nullif(btrim(dados_contato ->> 'email'), ''), true,
      coalesce(nullif(dados_contato ->> 'inicio_vigencia', '')::timestamptz, now()), nullif(dados_contato ->> 'fim_vigencia', '')::timestamptz,
      auth.uid(), auth.uid()
    ) on conflict (id) do update set
      escola_id = excluded.escola_id, nome_completo = excluded.nome_completo, cargo = excluded.cargo,
      papel_relacionamento = excluded.papel_relacionamento, telefone = excluded.telefone, email = excluded.email,
      principal = excluded.principal, inicio_vigencia = excluded.inicio_vigencia, fim_vigencia = excluded.fim_vigencia,
      atualizado_por = auth.uid();
  end if;

  select to_jsonb(visao) into retorno from public.v_visao_360_escolas visao where visao.id = v_escola_id;
  return retorno;
end;
$$;

create or replace function public.inativar_escola_cadastro_mestre(p_escola_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare retorno jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para inativar a escola';
  end if;
  update public.escolas
  set situacao_cadastro = 'inactive_customer', atualizado_por = auth.uid()
  where id = p_escola_id and arquivado_em is null;
  if not found then
    raise exception using errcode = 'P0002', message = 'Escola não encontrada ou arquivada';
  end if;
  select to_jsonb(visao) into retorno from public.v_visao_360_escolas visao where visao.id = p_escola_id;
  return retorno;
end;
$$;

revoke all on function public.listar_escolas_cadastro_mestre(text, integer, integer) from public;
revoke all on function public.salvar_cadastro_escola_cadastro_mestre(jsonb) from public;
revoke all on function public.inativar_escola_cadastro_mestre(uuid) from public;
grant execute on function public.listar_escolas_cadastro_mestre(text, integer, integer) to authenticated;
grant execute on function public.salvar_cadastro_escola_cadastro_mestre(jsonb) to authenticated;
grant execute on function public.inativar_escola_cadastro_mestre(uuid) to authenticated;

notify pgrst, 'reload schema';

commit;
