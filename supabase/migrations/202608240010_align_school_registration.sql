begin;

alter table public.redes_ensino
  add column if not exists codigo_municipio text,
  add column if not exists complemento text,
  add column if not exists microrregiao text,
  add column if not exists mesorregiao text;

alter table public.escolas
  add column if not exists quantidade_alunos integer;

update public.escolas escola
set quantidade_alunos = coalesce(total.quantidade_alunos, escola.quantidade_alunos, 0)
from (
  select matricula.escola_id, sum(matricula.quantidade_alunos)::integer as quantidade_alunos
  from public.historico_matriculas_escolas matricula
  join (
    select escola_id, max(ano_letivo) as ano_letivo
    from public.historico_matriculas_escolas
    group by escola_id
  ) ultimo
    on ultimo.escola_id = matricula.escola_id
   and ultimo.ano_letivo = matricula.ano_letivo
  where matricula.serie is null
  group by matricula.escola_id
) total
where total.escola_id = escola.id;

update public.escolas
set quantidade_alunos = 0
where quantidade_alunos is null;

alter table public.escolas
  alter column quantidade_alunos set default 0,
  alter column quantidade_alunos set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.escolas'::regclass
      and conname = 'escolas_quantidade_alunos_nao_negativa'
  ) then
    alter table public.escolas
      add constraint escolas_quantidade_alunos_nao_negativa
      check (quantidade_alunos >= 0);
  end if;
end;
$$;

-- Ambientes antigos ainda podem possuir estes atributos no endereço. Eles só
-- podem ser promovidos para a rede quando todas as escolas da rede concordam.
do $$
declare
  coluna text;
  conflitos integer;
begin
  foreach coluna in array array['codigo_municipio', 'complemento', 'microrregiao', 'mesorregiao']
  loop
    if exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'enderecos_escolas'
        and column_name = coluna
    ) then
      execute format(
        'select count(*) from (
           select escola.rede_ensino_id
           from public.enderecos_escolas endereco
           join public.escolas escola on escola.id = endereco.escola_id
           where nullif(btrim(endereco.%1$I), '''') is not null
           group by escola.rede_ensino_id
           having count(distinct nullif(btrim(endereco.%1$I), '''')) > 1
         ) conflito',
        coluna
      ) into conflitos;

      if conflitos > 0 then
        raise exception using
          errcode = '23514',
          message = format(
            'Não é possível transferir %s para redes_ensino: existem redes com valores divergentes entre escolas.',
            coluna
          );
      end if;

      execute format(
        'update public.redes_ensino rede
         set %1$I = origem.valor
         from (
           select escola.rede_ensino_id, max(nullif(btrim(endereco.%1$I), '''')) as valor
           from public.enderecos_escolas endereco
           join public.escolas escola on escola.id = endereco.escola_id
           group by escola.rede_ensino_id
         ) origem
         where origem.rede_ensino_id = rede.id
           and origem.valor is not null
           and nullif(btrim(rede.%1$I), '''') is null',
        coluna
      );
    end if;
  end loop;
end;
$$;

alter table public.enderecos_escolas
  drop column if exists codigo_municipio,
  drop column if exists complemento,
  drop column if exists microrregiao,
  drop column if exists mesorregiao;

create or replace function public.salvar_cadastro_escola(p_cadastro jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  dados_escola jsonb := coalesce(p_cadastro -> 'escola', '{}'::jsonb);
  dados_rede jsonb := p_cadastro -> 'rede';
  dados_endereco jsonb := p_cadastro -> 'endereco';
  dados_perfil jsonb := coalesce(p_cadastro -> 'perfil_comercial', '{}'::jsonb);
  dados_contato jsonb := p_cadastro -> 'contato';
  dados_vinculo jsonb := coalesce(p_cadastro -> 'vinculo_comercial', '{}'::jsonb);
  escola_id uuid := coalesce(nullif(dados_escola ->> 'id', '')::uuid, gen_random_uuid());
  rede_id uuid := nullif(dados_escola ->> 'rede_ensino_id', '')::uuid;
  endereco_id uuid;
  contato_id uuid;
  territorio_id uuid := nullif(dados_vinculo ->> 'territorio_comercial_id', '')::uuid;
  consultor_id uuid := nullif(dados_vinculo ->> 'consultor_id', '')::uuid;
  codigo_escola text;
  ano_letivo integer := coalesce(nullif(p_cadastro ->> 'ano_letivo', '')::integer, extract(year from current_date)::integer);
  matricula jsonb;
  segmento_id uuid;
  quantidade integer;
  total_alunos integer := 0;
  retorno jsonb;
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil sem acesso para salvar o cadastro da escola';
  end if;

  if rede_id is null then
    raise exception using errcode = '23502', message = 'Uma rede de ensino ativa é necessária para salvar a escola';
  end if;

  if territorio_id is null or consultor_id is null then
    raise exception using errcode = '23502', message = 'Território e consultor ativos são necessários para salvar a escola';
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

    if not found then
      raise exception using errcode = '23503', message = 'Rede de ensino inválida';
    end if;
  end if;

  codigo_escola := coalesce(
    nullif(btrim(dados_escola ->> 'codigo_escola'), ''),
    'ESC-' || upper(substr(replace(escola_id::text, '-', ''), 1, 8))
  );

  for matricula in
    select value
    from jsonb_array_elements(coalesce(p_cadastro -> 'matriculas', '[]'::jsonb))
  loop
    quantidade := coalesce(nullif(matricula ->> 'quantidade_alunos', '')::integer, 0);
    if quantidade < 0 then
      raise exception using errcode = '23514', message = 'A quantidade de alunos não pode ser negativa';
    end if;
    total_alunos := total_alunos + quantidade;
  end loop;

  insert into public.escolas (
    id,
    codigo_escola,
    nome_escola,
    razao_social,
    nome_fantasia,
    cnpj,
    codigo_sic,
    codigo_mec,
    segmento,
    porte,
    site,
    situacao_cadastro,
    rede_ensino_id,
    quantidade_alunos,
    criado_por,
    atualizado_por
  ) values (
    escola_id,
    codigo_escola,
    coalesce(dados_escola ->> 'nome_escola', ''),
    coalesce(dados_escola ->> 'razao_social', ''),
    coalesce(dados_escola ->> 'nome_fantasia', ''),
    nullif(regexp_replace(coalesce(dados_escola ->> 'cnpj', ''), '\D', '', 'g'), ''),
    nullif(btrim(dados_escola ->> 'codigo_sic'), ''),
    nullif(btrim(dados_escola ->> 'codigo_mec'), ''),
    coalesce(dados_escola ->> 'segmento', ''),
    nullif(btrim(dados_escola ->> 'porte'), ''),
    nullif(btrim(dados_escola ->> 'site'), ''),
    coalesce(nullif(dados_escola ->> 'situacao_cadastro', ''), 'included'),
    rede_id,
    total_alunos,
    auth.uid(),
    auth.uid()
  )
  on conflict (id) do update set
    codigo_escola = excluded.codigo_escola,
    nome_escola = excluded.nome_escola,
    razao_social = excluded.razao_social,
    nome_fantasia = excluded.nome_fantasia,
    cnpj = excluded.cnpj,
    codigo_sic = excluded.codigo_sic,
    codigo_mec = excluded.codigo_mec,
    segmento = excluded.segmento,
    porte = excluded.porte,
    site = excluded.site,
    situacao_cadastro = excluded.situacao_cadastro,
    rede_ensino_id = excluded.rede_ensino_id,
    quantidade_alunos = excluded.quantidade_alunos,
    atualizado_por = auth.uid();

  perform public.definir_vinculo_comercial_escola(
    escola_id,
    territorio_id,
    consultor_id,
    coalesce(nullif(btrim(dados_vinculo ->> 'motivo'), ''), 'Atualização no cadastro da escola')
  );

  if dados_endereco is not null then
    endereco_id := coalesce(nullif(dados_endereco ->> 'id', '')::uuid, gen_random_uuid());
    insert into public.enderecos_escolas (
      id,
      escola_id,
      tipo_endereco,
      cep,
      uf,
      municipio,
      logradouro,
      numero_logradouro,
      bairro,
      criado_por,
      atualizado_por
    ) values (
      endereco_id,
      escola_id,
      'primary',
      nullif(btrim(dados_endereco ->> 'cep'), ''),
      nullif(upper(btrim(dados_endereco ->> 'uf')), ''),
      nullif(btrim(dados_endereco ->> 'municipio'), ''),
      nullif(btrim(dados_endereco ->> 'logradouro'), ''),
      nullif(btrim(dados_endereco ->> 'numero_logradouro'), ''),
      nullif(btrim(dados_endereco ->> 'bairro'), ''),
      auth.uid(),
      auth.uid()
    )
    on conflict (id) do update set
      escola_id = excluded.escola_id,
      tipo_endereco = excluded.tipo_endereco,
      cep = excluded.cep,
      uf = excluded.uf,
      municipio = excluded.municipio,
      logradouro = excluded.logradouro,
      numero_logradouro = excluded.numero_logradouro,
      bairro = excluded.bairro,
      atualizado_por = auth.uid();
  end if;

  insert into public.perfis_comerciais_escolas (
    escola_id,
    classificacao,
    faixa_alunos,
    pontuacao_comercial,
    pontuacao_total,
    potencial,
    criado_por,
    atualizado_por
  ) values (
    escola_id,
    nullif(dados_perfil ->> 'classificacao', ''),
    nullif(btrim(dados_perfil ->> 'faixa_alunos'), ''),
    coalesce(nullif(dados_perfil ->> 'pontuacao_comercial', '')::integer, 0),
    coalesce(nullif(dados_perfil ->> 'pontuacao_total', '')::integer, 0),
    nullif(btrim(dados_perfil ->> 'potencial'), ''),
    auth.uid(),
    auth.uid()
  )
  on conflict (escola_id) do update set
    classificacao = excluded.classificacao,
    faixa_alunos = excluded.faixa_alunos,
    pontuacao_comercial = excluded.pontuacao_comercial,
    pontuacao_total = excluded.pontuacao_total,
    potencial = excluded.potencial,
    atualizado_por = auth.uid();

  for matricula in
    select value
    from jsonb_array_elements(coalesce(p_cadastro -> 'matriculas', '[]'::jsonb))
  loop
    select id into segmento_id
    from public.segmentos_ensino
    where codigo = matricula ->> 'codigo_segmento'
      and situacao = 'active';

    if segmento_id is null then
      raise exception using errcode = '23503', message = format('Segmento de ensino inválido: %s', matricula ->> 'codigo_segmento');
    end if;

    quantidade := coalesce(nullif(matricula ->> 'quantidade_alunos', '')::integer, 0);
    insert into public.historico_matriculas_escolas (
      escola_id,
      ano_letivo,
      segmento_ensino_id,
      serie,
      quantidade_alunos,
      medido_em,
      origem,
      criado_por
    ) values (
      escola_id,
      ano_letivo,
      segmento_id,
      null,
      quantidade,
      now(),
      'crm',
      auth.uid()
    )
    on conflict (escola_id, ano_letivo, segmento_ensino_id, (coalesce(serie, ''))) do update set
      quantidade_alunos = excluded.quantidade_alunos,
      medido_em = excluded.medido_em,
      origem = excluded.origem;
  end loop;

  if dados_contato is not null then
    contato_id := coalesce(nullif(dados_contato ->> 'id', '')::uuid, gen_random_uuid());
    insert into public.contatos (
      id,
      escola_id,
      nome_completo,
      cargo,
      papel_relacionamento,
      telefone,
      email,
      principal,
      inicio_vigencia,
      fim_vigencia,
      criado_por,
      atualizado_por
    ) values (
      contato_id,
      escola_id,
      coalesce(dados_contato ->> 'nome_completo', ''),
      nullif(btrim(dados_contato ->> 'cargo'), ''),
      nullif(btrim(dados_contato ->> 'papel_relacionamento'), ''),
      nullif(btrim(dados_contato ->> 'telefone'), ''),
      nullif(btrim(dados_contato ->> 'email'), ''),
      true,
      coalesce(nullif(dados_contato ->> 'inicio_vigencia', '')::timestamptz, now()),
      nullif(dados_contato ->> 'fim_vigencia', '')::timestamptz,
      auth.uid(),
      auth.uid()
    )
    on conflict (id) do update set
      escola_id = excluded.escola_id,
      nome_completo = excluded.nome_completo,
      cargo = excluded.cargo,
      papel_relacionamento = excluded.papel_relacionamento,
      telefone = excluded.telefone,
      email = excluded.email,
      principal = excluded.principal,
      inicio_vigencia = excluded.inicio_vigencia,
      fim_vigencia = excluded.fim_vigencia,
      atualizado_por = auth.uid();
  end if;

  select to_jsonb(visao)
  into retorno
  from public.v_visao_360_escolas visao
  where visao.id = escola_id;

  return retorno;
end;
$$;

revoke all on function public.salvar_cadastro_escola(jsonb) from public;
grant execute on function public.salvar_cadastro_escola(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
