begin;

-- A chave é interna ao fluxo de importação e não aparece no modelo CSV.
alter table public.escolas
  add column if not exists chave_origem_importacao text;

drop index if exists public.schools_sic_uidx;
drop index if exists public.escolas_codigo_sic_uidx;
create index if not exists indice_escolas_codigo_sic
  on public.escolas (upper(codigo_sic))
  where codigo_sic is not null;
create unique index if not exists indice_unico_escolas_chave_origem_importacao
  on public.escolas (chave_origem_importacao)
  where chave_origem_importacao is not null;

-- “Não informado” precisa ser diferente de “Não”.
alter table public.perfis_comerciais_escolas
  alter column nec drop not null,
  alter column nec drop default;

create or replace function private.uf_valida_importacao_escolas(p_valor text)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select upper(btrim(coalesce(p_valor, ''))) in
    ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO');
$$;

create or replace function private.email_valido_importacao_escolas(p_valor text)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select btrim(coalesce(p_valor, '')) ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$';
$$;

create or replace function private.validar_importacao_escolas(p_linhas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  item record;
  linha jsonb;
  outra record;
  linha_numero integer;
  erros jsonb;
  avisos jsonb;
  resultados jsonb := '[]'::jsonb;
  status_linha text;
  v_chave text;
  v_cnpj text;
  v_mec text;
  v_nome text;
  escolas_existentes uuid[];
  escola_existente uuid;
  duplicada_anterior boolean;
  inteiro integer;
  numero numeric;
  valor text;
  campo text;
  total integer;
  novas integer := 0;
  ignoradas integer := 0;
  invalidas integer := 0;
  pendentes integer := 0;
  avisos_total integer := 0;
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para importar escolas';
  end if;
  if jsonb_typeof(p_linhas) <> 'array' then
    raise exception using errcode = '22023', message = 'A importação deve conter uma lista de escolas';
  end if;
  total := jsonb_array_length(p_linhas);
  if total < 1 or total > 500 then
    raise exception using errcode = '22023', message = 'A importação deve conter entre 1 e 500 escolas';
  end if;

  for item in select value, ordinality from jsonb_array_elements(p_linhas) with ordinality loop
    linha := item.value;
    if jsonb_typeof(linha) <> 'object' then
      raise exception using errcode = '22023', message = 'O arquivo contém uma linha corrompida';
    end if;
    linha_numero := coalesce(private.inteiro_importacao_escolas(linha ->> 'linha'), item.ordinality::integer + 1);
    erros := '[]'::jsonb;
    avisos := '[]'::jsonb;
    escola_existente := null;
    duplicada_anterior := false;
    v_chave := nullif(btrim(coalesce(linha ->> 'chave_origem_importacao', '')), '');
    v_cnpj := nullif(regexp_replace(coalesce(linha ->> 'cnpj', ''), '\D', '', 'g'), '');
    if v_cnpj is not null and not private.cnpj_valido_importacao_escolas(v_cnpj) then
      avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'cnpj', 'mensagem', 'CNPJ inválido foi omitido.'));
      v_cnpj := null;
    end if;
    v_mec := nullif(upper(btrim(coalesce(linha ->> 'codigo_mec', ''))), '');

    if coalesce(linha ->> 'versao_template', '') <> '1' then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'versao_template', 'mensagem', 'Use a versão 1 do modelo.'));
    end if;
    if v_chave is null or length(v_chave) > 160 then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'chave_origem_importacao', 'mensagem', 'A identificação interna do arquivo está ausente ou inválida. Selecione o CSV novamente.'));
    end if;

    select array_agg(distinct encontrada.id) into escolas_existentes
    from (
      select escola.id from public.escolas escola where v_chave is not null and escola.chave_origem_importacao = v_chave
      union
      select escola.id from public.escolas escola where v_cnpj is not null and escola.cnpj = v_cnpj
      union
      select escola.id from public.escolas escola where v_mec is not null and upper(escola.codigo_mec) = v_mec
    ) encontrada;
    if coalesce(cardinality(escolas_existentes), 0) > 1 then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'identificadores', 'mensagem', 'A chave de origem, o CNPJ e o MEC apontam para escolas diferentes no banco.'));
    elsif coalesce(cardinality(escolas_existentes), 0) = 1 then
      escola_existente := escolas_existentes[1];
    end if;

    if escola_existente is null then
      for outra in select value, ordinality from jsonb_array_elements(p_linhas) with ordinality where ordinality < item.ordinality loop
        if (v_chave is not null and nullif(btrim(coalesce(outra.value ->> 'chave_origem_importacao', '')), '') = v_chave)
          or (v_cnpj is not null
            and private.cnpj_valido_importacao_escolas(regexp_replace(coalesce(outra.value ->> 'cnpj', ''), '\D', '', 'g'))
            and nullif(regexp_replace(coalesce(outra.value ->> 'cnpj', ''), '\D', '', 'g'), '') = v_cnpj)
          or (v_mec is not null and nullif(upper(btrim(coalesce(outra.value ->> 'codigo_mec', ''))), '') = v_mec) then
          duplicada_anterior := true;
          exit;
        end if;
      end loop;
    end if;

    if escola_existente is null and not duplicada_anterior and jsonb_array_length(erros) = 0 then
      v_nome := nullif(btrim(coalesce(linha ->> 'nome_escola', '')), '');
      if v_nome is null then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'nome_escola', 'mensagem', 'Nome ausente: será usado um nome provisório.')); end if;
      if nullif(btrim(coalesce(linha ->> 'razao_social', '')), '') is null then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'razao_social', 'mensagem', 'Razão social ausente: será usado o nome da escola.')); end if;
      if nullif(btrim(coalesce(linha ->> 'nome_fantasia', '')), '') is null then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'nome_fantasia', 'mensagem', 'Nome fantasia ausente: será usado o nome da escola.')); end if;
      if nullif(btrim(coalesce(linha ->> 'segmento_educacional', '')), '') is null then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'segmento_educacional', 'mensagem', 'Segmento ausente: será usado “Não informado”.')); end if;
      if private.situacao_importacao_escolas(linha ->> 'situacao_cadastro') is null then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'situacao_cadastro', 'mensagem', 'Situação ausente ou inválida: será usado “Incluído”.')); end if;

      valor := lower(btrim(coalesce(linha ->> 'segmento_comercial', '')));
      if valor not in ('', 'não informado', 'nao informado', 'premium', 'intermediário', 'intermediario', 'popular') then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'segmento_comercial', 'mensagem', 'Classificação inválida foi omitida.')); end if;
      valor := lower(btrim(coalesce(linha ->> 'nec', '')));
      if valor not in ('', 'não informado', 'nao informado', 'sim', 'não', 'nao') then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'nec', 'mensagem', 'Valor NEC inválido foi omitido.')); end if;
      valor := lower(btrim(coalesce(linha ->> 'pertence_rede', '')));
      if valor not in ('sim', 'não', 'nao') then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'pertence_rede', 'mensagem', 'Vínculo de rede indeterminado: será usada a rede Independente.'));
      elsif private.valor_booleano_importacao_escolas(linha ->> 'pertence_rede') and not exists (
        select 1 from public.redes_ensino rede
        where upper(rede.codigo) = upper(btrim(linha ->> 'codigo_rede')) and rede.situacao = 'active'
          and rede.arquivado_em is null and lower(rede.tipo_rede) <> 'independente'
      ) then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'codigo_rede', 'mensagem', 'Rede não encontrada: será usada a rede Independente.'));
      end if;

      if nullif(btrim(coalesce(linha ->> 'cep', '')), '') is not null
        and length(regexp_replace(linha ->> 'cep', '\D', '', 'g')) <> 8 then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'cep', 'mensagem', 'CEP inválido foi omitido.'));
      end if;
      if nullif(btrim(coalesce(linha ->> 'uf', '')), '') is not null and not private.uf_valida_importacao_escolas(linha ->> 'uf') then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'uf', 'mensagem', 'UF inválida foi omitida.'));
      end if;

      inteiro := private.inteiro_importacao_escolas(linha ->> 'ano_letivo');
      if inteiro is null or inteiro not between 2000 and 2200 then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'ano_letivo', 'mensagem', 'Ano letivo ausente ou inválido: não será criado histórico de matrículas.'));
      end if;
      foreach campo in array array['alunos_educacao_infantil', 'alunos_fundamental_anos_iniciais', 'alunos_fundamental_anos_finais', 'alunos_ensino_medio'] loop
        valor := btrim(coalesce(linha ->> campo, ''));
        if valor <> '' and (private.inteiro_importacao_escolas(valor) is null or private.inteiro_importacao_escolas(valor) < 0) then
          avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Quantidade inválida foi substituída por zero.'));
        end if;
      end loop;
      foreach campo in array array['pontuacao_comercial', 'pontuacao_total', 'pontuacao_saude'] loop
        valor := btrim(coalesce(linha ->> campo, ''));
        inteiro := private.inteiro_importacao_escolas(valor);
        if valor <> '' and (inteiro is null or inteiro not between 0 and 100) then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Score inválido foi omitido.')); end if;
      end loop;
      foreach campo in array array['receita_liquida_atual', 'ativacao_sm_direto'] loop
        valor := btrim(coalesce(linha ->> campo, ''));
        numero := private.numero_importacao_escolas(valor);
        if valor <> '' and (numero is null or numero < 0) then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Valor inválido foi omitido.')); end if;
      end loop;
      foreach campo in array array['oportunidade_mapeada', 'abertura_ftd', 'conta_estrategica', 'experiencia_ecos', 'estande_bett', 'patrocinado_bett'] loop
        valor := lower(btrim(coalesce(linha ->> campo, '')));
        if valor <> '' and valor not in ('sim', 'não', 'nao') then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Valor inválido foi omitido.')); end if;
      end loop;
      if nullif(btrim(coalesce(linha ->> 'confissao', '')), '') is not null and lower(btrim(linha ->> 'confissao')) not in ('católica', 'catolica', 'laica') then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'confissao', 'mensagem', 'Confissão inválida foi omitida.')); end if;
      if nullif(btrim(coalesce(linha ->> 'classe_matriz', '')), '') is not null and upper(btrim(linha ->> 'classe_matriz')) not in ('A','B','C','D','E') then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'classe_matriz', 'mensagem', 'Classe matriz inválida foi omitida.')); end if;
      if nullif(btrim(coalesce(linha ->> 'tipo_carteira', '')), '') is not null and lower(btrim(linha ->> 'tipo_carteira')) not in ('prospecção', 'prospeccao', 'base') then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'tipo_carteira', 'mensagem', 'Tipo de carteira inválido foi omitido.')); end if;
      if nullif(btrim(coalesce(linha ->> 'estrategia', '')), '') is not null and btrim(linha ->> 'estrategia') not in ('Conquistar','Expandir e Fidelizar','Antecipar Renovação','Renovar de Imediato') then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'estrategia', 'mensagem', 'Estratégia inválida foi omitida.')); end if;

      if nullif(btrim(coalesce(linha ->> 'codigo_territorio', '')), '') is null or not exists (
        select 1 from public.territorios_comerciais territorio where upper(territorio.codigo) = upper(btrim(linha ->> 'codigo_territorio'))
      ) then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'codigo_territorio', 'mensagem', 'Território ausente ou inexistente: não será criado vínculo comercial.')); end if;
      if nullif(btrim(coalesce(linha ->> 'matricula_consultor', '')), '') is null or not exists (
        select 1 from public.perfis_usuarios perfil where upper(perfil.matricula_funcional) = upper(btrim(linha ->> 'matricula_consultor')) and perfil.ativo and perfil.situacao_comercial = 'active'
      ) then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'matricula_consultor', 'mensagem', 'Consultor ausente ou inativo: não será criado vínculo comercial.')); end if;
      if nullif(btrim(coalesce(linha ->> 'nome_contato', '')), '') is null then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'nome_contato', 'mensagem', 'Contato sem nome não será criado.')); end if;
      if nullif(btrim(coalesce(linha ->> 'email_contato', '')), '') is not null and not private.email_valido_importacao_escolas(linha ->> 'email_contato') then avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'email_contato', 'mensagem', 'E-mail inválido foi omitido.')); end if;
    end if;

    if jsonb_array_length(erros) > 0 then
      status_linha := 'Inválida'; invalidas := invalidas + 1;
    elsif escola_existente is not null or duplicada_anterior then
      status_linha := 'Ignorada'; ignoradas := ignoradas + 1;
    else
      status_linha := 'Nova'; novas := novas + 1;
      if jsonb_array_length(avisos) > 0 or coalesce(private.valor_booleano_importacao_escolas(linha ->> 'validacao_pendente'), false) then pendentes := pendentes + 1; end if;
      avisos_total := avisos_total + jsonb_array_length(avisos);
    end if;
    resultados := resultados || jsonb_build_array(jsonb_build_object(
      'linha', linha_numero,
      'status', status_linha,
      'nome_escola', coalesce(nullif(btrim(linha ->> 'nome_escola'), ''), nullif(btrim(linha ->> 'nome_fantasia'), ''), ''),
      'escola_existente_id', escola_existente,
      'pendente', status_linha = 'Nova' and (jsonb_array_length(avisos) > 0 or coalesce(private.valor_booleano_importacao_escolas(linha ->> 'validacao_pendente'), false)),
      'erros', erros,
      'avisos', avisos
    ));
  end loop;

  return jsonb_build_object(
    'valido', invalidas = 0,
    'total', total,
    'novas', novas,
    'ignoradas', ignoradas,
    'invalidas', invalidas,
    'pendentes', pendentes,
    'avisos_total', avisos_total,
    'linhas', resultados
  );
end;
$$;

create or replace function public.validar_importacao_escolas_cadastro_mestre(p_linhas jsonb)
returns jsonb
language sql
security definer
set search_path = public, private, pg_temp
as $$
  select private.validar_importacao_escolas(p_linhas);
$$;

create or replace function public.importar_escolas_cadastro_mestre(p_linhas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  validacao jsonb;
  linha jsonb;
  validacao_linha jsonb;
  escola_id uuid;
  rede_id uuid;
  rede_independente_id uuid;
  territorio_id uuid;
  consultor_id uuid;
  segmento_id uuid;
  codigo_escola text;
  nome_escola text;
  classificacao text;
  situacao text;
  total_alunos integer;
  ano integer;
  cnpj text;
  cep text;
  uf text;
  endereco_possui_dados boolean;
  pendente boolean;
  importadas integer := 0;
  ids_importados uuid[] := '{}'::uuid[];
  escolas_importadas jsonb := '[]'::jsonb;
  segmento record;
begin
  validacao := private.validar_importacao_escolas(p_linhas);
  if not (validacao ->> 'valido')::boolean then
    return validacao || jsonb_build_object('sucesso', false, 'importadas', 0, 'escolas_importadas', '[]'::jsonb);
  end if;

  select id into rede_independente_id from public.redes_ensino
  where lower(nome) = 'independente' or lower(tipo_rede) = 'independente'
  order by case when lower(nome) = 'independente' then 0 else 1 end limit 1;
  if rede_independente_id is null then
    raise exception using errcode = '23503', message = 'A rede técnica Independente não está cadastrada';
  end if;

  for linha in select value from jsonb_array_elements(p_linhas) loop
    select item into validacao_linha from jsonb_array_elements(validacao -> 'linhas') item
    where (item ->> 'linha')::integer = private.inteiro_importacao_escolas(linha ->> 'linha') limit 1;
    if validacao_linha ->> 'status' <> 'Nova' then continue; end if;

    escola_id := gen_random_uuid();
    codigo_escola := 'ESC-' || upper(substr(replace(escola_id::text, '-', ''), 1, 8));
    nome_escola := coalesce(nullif(btrim(linha ->> 'nome_escola'), ''), 'Escola pendente — ' || codigo_escola);
    pendente := coalesce((validacao_linha ->> 'pendente')::boolean, true);
    rede_id := null;
    if private.valor_booleano_importacao_escolas(linha ->> 'pertence_rede') then
      select id into rede_id from public.redes_ensino
      where upper(codigo) = upper(btrim(linha ->> 'codigo_rede')) and situacao = 'active'
        and arquivado_em is null and lower(tipo_rede) <> 'independente' limit 1;
    end if;
    rede_id := coalesce(rede_id, rede_independente_id);

    cnpj := nullif(regexp_replace(coalesce(linha ->> 'cnpj', ''), '\D', '', 'g'), '');
    if cnpj is not null and not private.cnpj_valido_importacao_escolas(cnpj) then cnpj := null; end if;
    situacao := coalesce(private.situacao_importacao_escolas(linha ->> 'situacao_cadastro'), 'included');
    ano := private.inteiro_importacao_escolas(linha ->> 'ano_letivo');
    if ano is null or ano not between 2000 and 2200 then ano := null; end if;
    total_alunos := case when ano is null then 0 else
      greatest(coalesce(private.inteiro_importacao_escolas(linha ->> 'alunos_educacao_infantil'), 0), 0)
      + greatest(coalesce(private.inteiro_importacao_escolas(linha ->> 'alunos_fundamental_anos_iniciais'), 0), 0)
      + greatest(coalesce(private.inteiro_importacao_escolas(linha ->> 'alunos_fundamental_anos_finais'), 0), 0)
      + greatest(coalesce(private.inteiro_importacao_escolas(linha ->> 'alunos_ensino_medio'), 0), 0) end;

    insert into public.escolas (
      id, codigo_escola, nome_escola, razao_social, nome_fantasia, cnpj, codigo_sic, codigo_mec,
      segmento, porte, site, situacao_cadastro, rede_ensino_id, quantidade_alunos,
      chave_origem_importacao, criado_por, atualizado_por
    ) values (
      escola_id, codigo_escola, nome_escola,
      coalesce(nullif(btrim(linha ->> 'razao_social'), ''), nome_escola),
      coalesce(nullif(btrim(linha ->> 'nome_fantasia'), ''), nome_escola),
      cnpj, nullif(upper(btrim(linha ->> 'codigo_sic')), ''), nullif(upper(btrim(linha ->> 'codigo_mec')), ''),
      coalesce(nullif(btrim(linha ->> 'segmento_educacional'), ''), 'Não informado'),
      nullif(btrim(linha ->> 'porte'), ''), nullif(btrim(linha ->> 'site'), ''), situacao, rede_id, total_alunos,
      btrim(linha ->> 'chave_origem_importacao'), auth.uid(), auth.uid()
    );

    classificacao := case lower(btrim(coalesce(linha ->> 'segmento_comercial', '')))
      when 'premium' then 'premium' when 'popular' then 'popular'
      when 'intermediário' then 'intermediate' when 'intermediario' then 'intermediate' else null end;
    insert into public.perfis_comerciais_escolas (
      escola_id, classificacao, faixa_alunos, pontuacao_comercial, pontuacao_total, potencial, provincia, confissao,
      pertence_rede, nec, classe_matriz, estrategia, oportunidade_mapeada, abertura_ftd, plano_acao_ia,
      pontuacao_saude, temperatura_relacionamento, sinal_risco, potencial_crescimento, conta_estrategica,
      tipo_carteira, receita_liquida_atual, ativacao_sm_direto, experiencia_ecos, estande_bett,
      patrocinado_bett, validacao_pendente, criado_por, atualizado_por
    ) values (
      escola_id, classificacao, nullif(btrim(linha ->> 'faixa_alunos'), ''),
      case when private.inteiro_importacao_escolas(linha ->> 'pontuacao_comercial') between 0 and 100 then private.inteiro_importacao_escolas(linha ->> 'pontuacao_comercial') end,
      case when private.inteiro_importacao_escolas(linha ->> 'pontuacao_total') between 0 and 100 then private.inteiro_importacao_escolas(linha ->> 'pontuacao_total') end,
      nullif(btrim(linha ->> 'potencial'), ''), nullif(btrim(linha ->> 'provincia'), ''),
      case lower(btrim(coalesce(linha ->> 'confissao', ''))) when 'católica' then 'catholic' when 'catolica' then 'catholic' when 'laica' then 'secular' end,
      case when lower(btrim(coalesce(linha ->> 'pertence_rede', ''))) in ('sim','não','nao') then private.valor_booleano_importacao_escolas(linha ->> 'pertence_rede') end,
      case when lower(btrim(coalesce(linha ->> 'nec', ''))) in ('sim','não','nao') then private.valor_booleano_importacao_escolas(linha ->> 'nec') end,
      case when upper(btrim(coalesce(linha ->> 'classe_matriz', ''))) in ('A','B','C','D','E') then upper(btrim(linha ->> 'classe_matriz')) end,
      case when btrim(coalesce(linha ->> 'estrategia', '')) in ('Conquistar','Expandir e Fidelizar','Antecipar Renovação','Renovar de Imediato') then btrim(linha ->> 'estrategia') end,
      case when lower(btrim(coalesce(linha ->> 'oportunidade_mapeada', ''))) in ('sim','não','nao') then private.valor_booleano_importacao_escolas(linha ->> 'oportunidade_mapeada') end,
      case when lower(btrim(coalesce(linha ->> 'abertura_ftd', ''))) in ('sim','não','nao') then private.valor_booleano_importacao_escolas(linha ->> 'abertura_ftd') end,
      nullif(btrim(linha ->> 'plano_acao_ia'), ''),
      case when private.inteiro_importacao_escolas(linha ->> 'pontuacao_saude') between 0 and 100 then private.inteiro_importacao_escolas(linha ->> 'pontuacao_saude') end,
      nullif(btrim(linha ->> 'temperatura_relacionamento'), ''), nullif(btrim(linha ->> 'sinal_risco'), ''), nullif(btrim(linha ->> 'potencial_crescimento'), ''),
      case when lower(btrim(coalesce(linha ->> 'conta_estrategica', ''))) in ('sim','não','nao') then private.valor_booleano_importacao_escolas(linha ->> 'conta_estrategica') end,
      case lower(btrim(coalesce(linha ->> 'tipo_carteira', ''))) when 'prospecção' then 'prospecting' when 'prospeccao' then 'prospecting' when 'base' then 'base' end,
      case when private.numero_importacao_escolas(linha ->> 'receita_liquida_atual') >= 0 then private.numero_importacao_escolas(linha ->> 'receita_liquida_atual') end,
      case when private.numero_importacao_escolas(linha ->> 'ativacao_sm_direto') >= 0 then private.numero_importacao_escolas(linha ->> 'ativacao_sm_direto') end,
      case when lower(btrim(coalesce(linha ->> 'experiencia_ecos', ''))) in ('sim','não','nao') then private.valor_booleano_importacao_escolas(linha ->> 'experiencia_ecos') end,
      case when lower(btrim(coalesce(linha ->> 'estande_bett', ''))) in ('sim','não','nao') then private.valor_booleano_importacao_escolas(linha ->> 'estande_bett') end,
      case when lower(btrim(coalesce(linha ->> 'patrocinado_bett', ''))) in ('sim','não','nao') then private.valor_booleano_importacao_escolas(linha ->> 'patrocinado_bett') end,
      pendente, auth.uid(), auth.uid()
    );

    cep := nullif(regexp_replace(coalesce(linha ->> 'cep', ''), '\D', '', 'g'), '');
    if cep is not null and length(cep) <> 8 then cep := null; end if;
    uf := case when private.uf_valida_importacao_escolas(linha ->> 'uf') then upper(btrim(linha ->> 'uf')) end;
    endereco_possui_dados := cep is not null or uf is not null
      or nullif(btrim(coalesce(linha ->> 'municipio', '')), '') is not null
      or nullif(btrim(coalesce(linha ->> 'logradouro', '')), '') is not null
      or nullif(btrim(coalesce(linha ->> 'numero_logradouro', '')), '') is not null
      or nullif(btrim(coalesce(linha ->> 'bairro', '')), '') is not null;
    if endereco_possui_dados then
      insert into public.enderecos_escolas (
        escola_id, tipo_endereco, cep, uf, municipio, logradouro, numero_logradouro, bairro, criado_por, atualizado_por
      ) values (
        escola_id, 'primary', cep, uf, nullif(btrim(linha ->> 'municipio'), ''), nullif(btrim(linha ->> 'logradouro'), ''),
        nullif(btrim(linha ->> 'numero_logradouro'), ''), nullif(btrim(linha ->> 'bairro'), ''), auth.uid(), auth.uid()
      );
    end if;

    if ano is not null then
      for segmento in select * from (values
        ('educacao_infantil', 'alunos_educacao_infantil'),
        ('fundamental_anos_iniciais', 'alunos_fundamental_anos_iniciais'),
        ('fundamental_anos_finais', 'alunos_fundamental_anos_finais'),
        ('ensino_medio', 'alunos_ensino_medio')
      ) as dados(codigo, campo) loop
        select id into segmento_id from public.segmentos_ensino where codigo = segmento.codigo and situacao = 'active';
        if segmento_id is not null then
          insert into public.historico_matriculas_escolas (
            escola_id, ano_letivo, segmento_ensino_id, serie, quantidade_alunos, medido_em, origem, criado_por
          ) values (
            escola_id, ano, segmento_id, null, greatest(coalesce(private.inteiro_importacao_escolas(linha ->> segmento.campo), 0), 0), now(), 'importacao_csv', auth.uid()
          );
        end if;
      end loop;
    end if;

    if nullif(btrim(coalesce(linha ->> 'nome_contato', '')), '') is not null then
      insert into public.contatos (
        escola_id, nome_completo, cargo, papel_relacionamento, telefone, email, principal,
        inicio_vigencia, fim_vigencia, criado_por, atualizado_por
      ) values (
        escola_id, btrim(linha ->> 'nome_contato'), nullif(btrim(linha ->> 'cargo_contato'), ''),
        nullif(btrim(linha ->> 'papel_relacionamento_contato'), ''), nullif(btrim(linha ->> 'telefone_contato'), ''),
        case when private.email_valido_importacao_escolas(linha ->> 'email_contato') then lower(btrim(linha ->> 'email_contato')) end,
        true, now(), null, auth.uid(), auth.uid()
      );
    end if;

    select id into territorio_id from public.territorios_comerciais
    where upper(codigo) = upper(btrim(linha ->> 'codigo_territorio')) limit 1;
    select id into consultor_id from public.perfis_usuarios
    where upper(matricula_funcional) = upper(btrim(linha ->> 'matricula_consultor')) and ativo and situacao_comercial = 'active' limit 1;
    if territorio_id is not null and consultor_id is not null then
      insert into public.vinculos_comerciais_escolas (
        escola_id, territorio_comercial_id, consultor_id, inicio_vigencia, fim_vigencia, motivo, origem, criado_por
      ) values (
        escola_id, territorio_id, consultor_id, clock_timestamp(), null, 'Importação em massa por CSV', 'importacao_csv', auth.uid()
      );
    end if;
    importadas := importadas + 1;
    ids_importados := array_append(ids_importados, escola_id);
  end loop;

  select coalesce(jsonb_agg(to_jsonb(visao)), '[]'::jsonb) into escolas_importadas
  from public.v_visao_360_escolas visao where visao.id = any(ids_importados);
  return validacao || jsonb_build_object('sucesso', true, 'importadas', importadas, 'escolas_importadas', escolas_importadas);
exception
  when unique_violation then
    raise exception using errcode = '23505', message = 'Outro cadastro utilizou uma chave de origem, CNPJ ou MEC durante a importação. Valide o arquivo novamente.';
end;
$$;

-- Salvamento progressivo de rascunhos: relações opcionais deixam de bloquear a edição.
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
  dados_vinculo jsonb := p_cadastro -> 'vinculo_comercial';
  v_escola_id uuid := coalesce(nullif(dados_escola ->> 'id', '')::uuid, gen_random_uuid());
  rede_id uuid := nullif(dados_escola ->> 'rede_ensino_id', '')::uuid;
  territorio_id uuid := nullif(dados_vinculo ->> 'territorio_comercial_id', '')::uuid;
  consultor_id uuid := nullif(dados_vinculo ->> 'consultor_id', '')::uuid;
  endereco_id uuid;
  contato_id uuid;
  codigo_escola text;
  nome_escola text;
  ano_letivo integer := nullif(p_cadastro ->> 'ano_letivo', '')::integer;
  matricula jsonb;
  segmento_id uuid;
  quantidade integer;
  total_alunos integer := 0;
  vinculo_atual public.vinculos_comerciais_escolas%rowtype;
  pendente boolean;
  retorno jsonb;
begin
  if auth.uid() is null then raise exception using errcode = '42501', message = 'Sessão autenticada necessária para salvar a escola'; end if;
  if rede_id is null or not exists (select 1 from public.redes_ensino where id = rede_id) then raise exception using errcode = '23503', message = 'Rede de ensino inválida'; end if;
  if territorio_id is not null and not exists (select 1 from public.territorios_comerciais where id = territorio_id) then raise exception using errcode = '23503', message = 'Território comercial inválido'; end if;
  if consultor_id is not null and not exists (select 1 from public.perfis_usuarios where id = consultor_id and ativo and situacao_comercial = 'active') then raise exception using errcode = '23503', message = 'Consultor inválido ou inativo'; end if;

  if dados_rede is not null then
    if not public.pode_gerenciar_dados_mestres() then raise exception using errcode = '42501', message = 'Somente Diretoria ou Administrador pode alterar dados compartilhados da rede'; end if;
    update public.redes_ensino set codigo_municipio = nullif(btrim(dados_rede ->> 'codigo_municipio'), ''), complemento = nullif(btrim(dados_rede ->> 'complemento'), ''), microrregiao = nullif(btrim(dados_rede ->> 'microrregiao'), ''), mesorregiao = nullif(btrim(dados_rede ->> 'mesorregiao'), '') where id = rede_id;
  end if;

  codigo_escola := coalesce(nullif(btrim(dados_escola ->> 'codigo_escola'), ''), 'ESC-' || upper(substr(replace(v_escola_id::text, '-', ''), 1, 8)));
  nome_escola := coalesce(nullif(btrim(dados_escola ->> 'nome_escola'), ''), nullif(btrim(dados_escola ->> 'nome_fantasia'), ''), nullif(btrim(dados_escola ->> 'razao_social'), ''), 'Escola pendente — ' || codigo_escola);
  for matricula in select value from jsonb_array_elements(coalesce(p_cadastro -> 'matriculas', '[]'::jsonb)) loop
    quantidade := greatest(coalesce(nullif(matricula ->> 'quantidade_alunos', '')::integer, 0), 0);
    total_alunos := total_alunos + quantidade;
  end loop;
  insert into public.escolas (id, codigo_escola, nome_escola, razao_social, nome_fantasia, cnpj, codigo_sic, codigo_mec, segmento, porte, site, situacao_cadastro, rede_ensino_id, quantidade_alunos, criado_por, atualizado_por)
  values (v_escola_id, codigo_escola, nome_escola, coalesce(nullif(btrim(dados_escola ->> 'razao_social'), ''), nome_escola), coalesce(nullif(btrim(dados_escola ->> 'nome_fantasia'), ''), nome_escola), nullif(regexp_replace(coalesce(dados_escola ->> 'cnpj', ''), '\D', '', 'g'), ''), nullif(btrim(dados_escola ->> 'codigo_sic'), ''), nullif(btrim(dados_escola ->> 'codigo_mec'), ''), coalesce(nullif(btrim(dados_escola ->> 'segmento'), ''), 'Não informado'), nullif(btrim(dados_escola ->> 'porte'), ''), nullif(btrim(dados_escola ->> 'site'), ''), coalesce(private.situacao_importacao_escolas(dados_escola ->> 'situacao_cadastro'), 'included'), rede_id, total_alunos, auth.uid(), auth.uid())
  on conflict (id) do update set codigo_escola=excluded.codigo_escola, nome_escola=excluded.nome_escola, razao_social=excluded.razao_social, nome_fantasia=excluded.nome_fantasia, cnpj=excluded.cnpj, codigo_sic=excluded.codigo_sic, codigo_mec=excluded.codigo_mec, segmento=excluded.segmento, porte=excluded.porte, site=excluded.site, situacao_cadastro=excluded.situacao_cadastro, rede_ensino_id=excluded.rede_ensino_id, quantidade_alunos=excluded.quantidade_alunos, atualizado_por=auth.uid();

  if territorio_id is not null and consultor_id is not null then
    select vinculo.* into vinculo_atual from public.vinculos_comerciais_escolas vinculo where vinculo.escola_id=v_escola_id and vinculo.fim_vigencia is null order by vinculo.inicio_vigencia desc limit 1 for update;
    if found and (vinculo_atual.territorio_comercial_id <> territorio_id or vinculo_atual.consultor_id <> consultor_id) then update public.vinculos_comerciais_escolas set fim_vigencia=clock_timestamp(), motivo=coalesce(nullif(btrim(dados_vinculo ->> 'motivo'), ''), motivo) where id=vinculo_atual.id; end if;
    if not found or vinculo_atual.territorio_comercial_id <> territorio_id or vinculo_atual.consultor_id <> consultor_id then insert into public.vinculos_comerciais_escolas (escola_id, territorio_comercial_id, consultor_id, inicio_vigencia, motivo, origem, criado_por) values (v_escola_id, territorio_id, consultor_id, clock_timestamp(), coalesce(nullif(btrim(dados_vinculo ->> 'motivo'), ''), 'Atualização no cadastro da escola'), 'crm', auth.uid()); end if;
  end if;

  if dados_endereco is not null then
    endereco_id := coalesce(nullif(dados_endereco ->> 'id', '')::uuid, gen_random_uuid());
    insert into public.enderecos_escolas (id, escola_id, tipo_endereco, cep, uf, municipio, logradouro, numero_logradouro, bairro, criado_por, atualizado_por)
    values (endereco_id, v_escola_id, 'primary', case when length(regexp_replace(coalesce(dados_endereco ->> 'cep',''),'\D','','g'))=8 then regexp_replace(dados_endereco ->> 'cep','\D','','g') end, case when private.uf_valida_importacao_escolas(dados_endereco ->> 'uf') then upper(btrim(dados_endereco ->> 'uf')) end, nullif(btrim(dados_endereco ->> 'municipio'), ''), nullif(btrim(dados_endereco ->> 'logradouro'), ''), nullif(btrim(dados_endereco ->> 'numero_logradouro'), ''), nullif(btrim(dados_endereco ->> 'bairro'), ''), auth.uid(), auth.uid())
    on conflict (id) do update set cep=excluded.cep, uf=excluded.uf, municipio=excluded.municipio, logradouro=excluded.logradouro, numero_logradouro=excluded.numero_logradouro, bairro=excluded.bairro, atualizado_por=auth.uid();
  end if;

  insert into public.perfis_comerciais_escolas (escola_id, classificacao, faixa_alunos, pontuacao_comercial, pontuacao_total, potencial, nec, validacao_pendente, criado_por, atualizado_por)
  values (v_escola_id, case when dados_perfil ->> 'classificacao' in ('premium','intermediate','popular') then dados_perfil ->> 'classificacao' end, nullif(btrim(dados_perfil ->> 'faixa_alunos'), ''), case when nullif(dados_perfil ->> 'pontuacao_comercial','')::integer between 0 and 100 then nullif(dados_perfil ->> 'pontuacao_comercial','')::integer end, case when nullif(dados_perfil ->> 'pontuacao_total','')::integer between 0 and 100 then nullif(dados_perfil ->> 'pontuacao_total','')::integer end, nullif(btrim(dados_perfil ->> 'potencial'), ''), case when jsonb_typeof(dados_perfil -> 'nec')='boolean' then (dados_perfil ->> 'nec')::boolean end, coalesce((dados_perfil ->> 'validacao_pendente')::boolean, true), auth.uid(), auth.uid())
  on conflict (escola_id) do update set classificacao=excluded.classificacao, faixa_alunos=excluded.faixa_alunos, pontuacao_comercial=coalesce(excluded.pontuacao_comercial, perfis_comerciais_escolas.pontuacao_comercial), pontuacao_total=coalesce(excluded.pontuacao_total, perfis_comerciais_escolas.pontuacao_total), potencial=coalesce(excluded.potencial, perfis_comerciais_escolas.potencial), nec=excluded.nec, validacao_pendente=excluded.validacao_pendente, atualizado_por=auth.uid();

  if ano_letivo between 2000 and 2200 then
    for matricula in select value from jsonb_array_elements(coalesce(p_cadastro -> 'matriculas', '[]'::jsonb)) loop
      select id into segmento_id from public.segmentos_ensino where codigo=matricula ->> 'codigo_segmento' and situacao='active';
      if segmento_id is null then raise exception using errcode='23503', message=format('Segmento de ensino inválido: %s', matricula ->> 'codigo_segmento'); end if;
      quantidade := greatest(coalesce(nullif(matricula ->> 'quantidade_alunos','')::integer,0),0);
      insert into public.historico_matriculas_escolas (escola_id, ano_letivo, segmento_ensino_id, serie, quantidade_alunos, medido_em, origem, criado_por) values (v_escola_id, ano_letivo, segmento_id, null, quantidade, now(), 'crm', auth.uid()) on conflict (escola_id, ano_letivo, segmento_ensino_id, (coalesce(serie,''))) do update set quantidade_alunos=excluded.quantidade_alunos, medido_em=excluded.medido_em, origem=excluded.origem;
    end loop;
  end if;

  if dados_contato is not null and nullif(btrim(dados_contato ->> 'nome_completo'),'') is not null then
    contato_id := coalesce(nullif(dados_contato ->> 'id','')::uuid, gen_random_uuid());
    insert into public.contatos (id, escola_id, nome_completo, cargo, papel_relacionamento, telefone, email, principal, inicio_vigencia, fim_vigencia, criado_por, atualizado_por)
    values (contato_id, v_escola_id, btrim(dados_contato ->> 'nome_completo'), nullif(btrim(dados_contato ->> 'cargo'),''), nullif(btrim(dados_contato ->> 'papel_relacionamento'),''), nullif(btrim(dados_contato ->> 'telefone'),''), case when private.email_valido_importacao_escolas(dados_contato ->> 'email') then lower(btrim(dados_contato ->> 'email')) end, true, coalesce(nullif(dados_contato ->> 'inicio_vigencia','')::timestamptz,now()), nullif(dados_contato ->> 'fim_vigencia','')::timestamptz, auth.uid(), auth.uid())
    on conflict (id) do update set nome_completo=excluded.nome_completo, cargo=excluded.cargo, papel_relacionamento=excluded.papel_relacionamento, telefone=excluded.telefone, email=excluded.email, inicio_vigencia=excluded.inicio_vigencia, fim_vigencia=excluded.fim_vigencia, atualizado_por=auth.uid();
  end if;

  pendente := coalesce((dados_perfil ->> 'validacao_pendente')::boolean, true)
    or nome_escola like 'Escola pendente — %'
    or nullif(btrim(dados_escola ->> 'razao_social'),'') is null
    or nullif(btrim(dados_escola ->> 'nome_fantasia'),'') is null
    or nullif(btrim(dados_escola ->> 'segmento'),'') is null
    or btrim(dados_escola ->> 'segmento') = 'Não informado'
    or coalesce((dados_perfil ->> 'classificacao') not in ('premium','intermediate','popular'), true)
    or coalesce(jsonb_typeof(dados_perfil -> 'nec') <> 'boolean', true)
    or not exists (select 1 from public.vinculos_comerciais_escolas where escola_id=v_escola_id and fim_vigencia is null);
  update public.perfis_comerciais_escolas set validacao_pendente=pendente, atualizado_por=auth.uid() where escola_id=v_escola_id;

  select to_jsonb(visao) into retorno from public.v_visao_360_escolas visao where visao.id=v_escola_id;
  return retorno;
end;
$$;

revoke all on function public.validar_importacao_escolas_cadastro_mestre(jsonb) from public;
revoke all on function public.importar_escolas_cadastro_mestre(jsonb) from public;
revoke all on function private.validar_importacao_escolas(jsonb) from public;
revoke all on function public.salvar_cadastro_escola_cadastro_mestre(jsonb) from public;
grant execute on function public.validar_importacao_escolas_cadastro_mestre(jsonb) to authenticated;
grant execute on function public.importar_escolas_cadastro_mestre(jsonb) to authenticated;
grant execute on function public.salvar_cadastro_escola_cadastro_mestre(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
