begin;

create or replace function private.valor_booleano_importacao_escolas(p_valor text)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select case lower(btrim(coalesce(p_valor, '')))
    when 'sim' then true
    when 'não' then false
    when 'nao' then false
    else null
  end;
$$;

create or replace function private.numero_importacao_escolas(p_valor text)
returns numeric
language plpgsql
immutable
set search_path = pg_catalog
as $$
declare
  normalizado text := regexp_replace(btrim(coalesce(p_valor, '')), '[^0-9,.-]', '', 'g');
begin
  if normalizado = '' then return null; end if;
  if position(',' in normalizado) > 0 then
    normalizado := replace(replace(normalizado, '.', ''), ',', '.');
  end if;
  return normalizado::numeric;
exception when others then
  return null;
end;
$$;

create or replace function private.inteiro_importacao_escolas(p_valor text)
returns integer
language plpgsql
immutable
set search_path = pg_catalog
as $$
begin
  if btrim(coalesce(p_valor, '')) !~ '^-?[0-9]+$' then return null; end if;
  return btrim(p_valor)::integer;
exception when others then
  return null;
end;
$$;

create or replace function private.cnpj_valido_importacao_escolas(p_valor text)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog
as $$
declare
  valor text := regexp_replace(coalesce(p_valor, ''), '\D', '', 'g');
  pesos1 integer[] := array[5,4,3,2,9,8,7,6,5,4,3,2];
  pesos2 integer[] := array[6,5,4,3,2,9,8,7,6,5,4,3,2];
  soma integer := 0;
  resto integer;
  digito1 integer;
  digito2 integer;
begin
  if length(valor) <> 14 or valor ~ '^([0-9])\1{13}$' then return false; end if;
  for indice in 1..12 loop soma := soma + substr(valor, indice, 1)::integer * pesos1[indice]; end loop;
  resto := soma % 11;
  digito1 := case when resto < 2 then 0 else 11 - resto end;
  soma := 0;
  for indice in 1..13 loop soma := soma + substr(valor, indice, 1)::integer * pesos2[indice]; end loop;
  resto := soma % 11;
  digito2 := case when resto < 2 then 0 else 11 - resto end;
  return substr(valor, 13, 1)::integer = digito1 and substr(valor, 14, 1)::integer = digito2;
end;
$$;

create or replace function private.situacao_importacao_escolas(p_valor text)
returns text
language sql
immutable
set search_path = pg_catalog
as $$
  select case lower(btrim(coalesce(p_valor, '')))
    when '' then 'included'
    when 'incluído' then 'included'
    when 'incluido' then 'included'
    when 'included' then 'included'
    when 'cliente ativo' then 'active_customer'
    when 'active_customer' then 'active_customer'
    when 'cliente inativo' then 'inactive_customer'
    when 'inactive_customer' then 'inactive_customer'
    when 'aguardando exclusão' then 'pending_deletion'
    when 'aguardando exclusao' then 'pending_deletion'
    when 'pending_deletion' then 'pending_deletion'
    when 'aguardando inativação' then 'pending_inactivation'
    when 'aguardando inativacao' then 'pending_inactivation'
    when 'pending_inactivation' then 'pending_inactivation'
    else null
  end;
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
  linha_numero integer;
  erros jsonb;
  resultados jsonb := '[]'::jsonb;
  status_linha text;
  v_cnpj text;
  v_sic text;
  v_mec text;
  pertence_rede boolean;
  rede_id uuid;
  territorio_id uuid;
  consultor_id uuid;
  escolas_existentes uuid[];
  escola_existente uuid;
  duplicadas integer;
  numero numeric;
  inteiro integer;
  campo text;
  valor text;
  total integer := coalesce(jsonb_array_length(p_linhas), 0);
  novas integer := 0;
  ignoradas integer := 0;
  invalidas integer := 0;
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para importar escolas';
  end if;
  if jsonb_typeof(p_linhas) <> 'array' then
    raise exception using errcode = '22023', message = 'A importação deve conter uma lista de escolas';
  end if;
  if total < 1 or total > 500 then
    raise exception using errcode = '22023', message = 'A importação deve conter entre 1 e 500 escolas';
  end if;

  for item in select value, ordinality from jsonb_array_elements(p_linhas) with ordinality loop
    linha := item.value;
    linha_numero := coalesce(private.inteiro_importacao_escolas(linha ->> 'linha'), item.ordinality::integer + 1);
    erros := '[]'::jsonb;
    escola_existente := null;
    rede_id := null;
    territorio_id := null;
    consultor_id := null;
    v_cnpj := nullif(regexp_replace(coalesce(linha ->> 'cnpj', ''), '\D', '', 'g'), '');
    v_sic := nullif(upper(btrim(coalesce(linha ->> 'codigo_sic', ''))), '');
    v_mec := nullif(upper(btrim(coalesce(linha ->> 'codigo_mec', ''))), '');

    if coalesce(linha ->> 'versao_template', '') <> '1' then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'versao_template', 'mensagem', 'Use a versão 1 do modelo.'));
    end if;
    if v_cnpj is null and v_sic is null and v_mec is null then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'cnpj', 'mensagem', 'Informe ao menos CNPJ, SIC ou MEC.'));
    end if;
    if v_cnpj is not null and not private.cnpj_valido_importacao_escolas(v_cnpj) then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'cnpj', 'mensagem', 'CNPJ inválido.'));
    end if;

    foreach campo in array array['cnpj', 'codigo_sic', 'codigo_mec'] loop
      valor := case campo when 'cnpj' then v_cnpj when 'codigo_sic' then v_sic else v_mec end;
      if valor is not null then
        select count(*)::integer into duplicadas
        from jsonb_array_elements(p_linhas) outra
        where case campo
          when 'cnpj' then nullif(regexp_replace(coalesce(outra ->> campo, ''), '\D', '', 'g'), '')
          else nullif(upper(btrim(coalesce(outra ->> campo, ''))), '')
        end = valor;
        if duplicadas > 1 then
          erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Identificador repetido dentro do arquivo.'));
        end if;
      end if;
    end loop;

    select array_agg(distinct encontrada.id) into escolas_existentes
    from (
      select escola.id from public.escolas escola where v_cnpj is not null and escola.cnpj = v_cnpj
      union
      select escola.id from public.escolas escola where v_sic is not null and upper(escola.codigo_sic) = v_sic
      union
      select escola.id from public.escolas escola where v_mec is not null and upper(escola.codigo_mec) = v_mec
    ) encontrada;
    if coalesce(cardinality(escolas_existentes), 0) > 1 then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'identificadores', 'mensagem', 'CNPJ, SIC e MEC apontam para escolas diferentes no banco.'));
    elsif coalesce(cardinality(escolas_existentes), 0) = 1 then
      escola_existente := escolas_existentes[1];
    end if;

    -- Uma escola existente é somente ignorada. Nunca é atualizada pela importação.
    if escola_existente is null then
      foreach campo in array array['nome_escola', 'razao_social', 'nome_fantasia', 'segmento_educacional'] loop
        if nullif(btrim(coalesce(linha ->> campo, '')), '') is null then
          erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Campo obrigatório.'));
        end if;
      end loop;

      if lower(btrim(coalesce(linha ->> 'segmento_comercial', ''))) not in ('premium', 'intermediário', 'intermediario', 'popular') then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'segmento_comercial', 'mensagem', 'Use Premium, Intermediário ou Popular.'));
      end if;
      if lower(btrim(coalesce(linha ->> 'nec', ''))) not in ('sim', 'não', 'nao') then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'nec', 'mensagem', 'Informe Sim ou Não.'));
      end if;
      if lower(btrim(coalesce(linha ->> 'pertence_rede', ''))) not in ('sim', 'não', 'nao') then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'pertence_rede', 'mensagem', 'Informe Sim ou Não.'));
      else
        pertence_rede := private.valor_booleano_importacao_escolas(linha ->> 'pertence_rede');
        if pertence_rede then
          if nullif(btrim(coalesce(linha ->> 'codigo_rede', '')), '') is null then
            erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'codigo_rede', 'mensagem', 'Informe o código de uma rede existente.'));
          else
            select rede.id into rede_id from public.redes_ensino rede
            where upper(rede.codigo) = upper(btrim(linha ->> 'codigo_rede'))
              and rede.situacao = 'active' and rede.arquivado_em is null
              and lower(rede.tipo_rede) <> 'independente'
            limit 1;
            if rede_id is null then
              erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'codigo_rede', 'mensagem', 'Rede ativa não encontrada.'));
            end if;
          end if;
        else
          select rede.id into rede_id from public.redes_ensino rede
          where lower(rede.nome) = 'independente' or lower(rede.tipo_rede) = 'independente'
          order by case when lower(rede.nome) = 'independente' then 0 else 1 end limit 1;
          if rede_id is null then
            erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'codigo_rede', 'mensagem', 'A rede técnica Independente não está cadastrada.'));
          end if;
        end if;
      end if;

      if private.situacao_importacao_escolas(linha ->> 'situacao_cadastro') is null then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'situacao_cadastro', 'mensagem', 'Situação cadastral inválida.'));
      end if;
      if nullif(btrim(coalesce(linha ->> 'uf', '')), '') is null or upper(btrim(linha ->> 'uf')) not in ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO') then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'uf', 'mensagem', 'Informe uma UF brasileira válida.'));
      end if;
      foreach campo in array array['municipio', 'logradouro'] loop
        if nullif(btrim(coalesce(linha ->> campo, '')), '') is null then
          erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Campo obrigatório para o endereço principal.'));
        end if;
      end loop;
      if nullif(regexp_replace(coalesce(linha ->> 'cep', ''), '\D', '', 'g'), '') is not null and length(regexp_replace(linha ->> 'cep', '\D', '', 'g')) <> 8 then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'cep', 'mensagem', 'CEP deve possuir 8 dígitos.'));
      end if;

      inteiro := private.inteiro_importacao_escolas(linha ->> 'ano_letivo');
      if inteiro is null or inteiro not between 2000 and 2200 then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'ano_letivo', 'mensagem', 'Informe um ano letivo entre 2000 e 2200.'));
      end if;
      foreach campo in array array['alunos_educacao_infantil', 'alunos_fundamental_anos_iniciais', 'alunos_fundamental_anos_finais', 'alunos_ensino_medio'] loop
        valor := btrim(coalesce(linha ->> campo, ''));
        inteiro := case when valor = '' then 0 else private.inteiro_importacao_escolas(valor) end;
        if inteiro is null or inteiro < 0 then
          erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Informe um número inteiro não negativo.'));
        end if;
      end loop;

      foreach campo in array array['pontuacao_comercial', 'pontuacao_total', 'pontuacao_saude'] loop
        valor := btrim(coalesce(linha ->> campo, ''));
        if valor <> '' then
          inteiro := private.inteiro_importacao_escolas(valor);
          if inteiro is null or inteiro not between 0 and 100 then
            erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Informe um score inteiro de 0 a 100.'));
          end if;
        end if;
      end loop;
      foreach campo in array array['receita_liquida_atual', 'ativacao_sm_direto'] loop
        valor := btrim(coalesce(linha ->> campo, ''));
        if valor <> '' then
          numero := private.numero_importacao_escolas(valor);
          if numero is null or numero < 0 then
            erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Informe um valor não negativo.'));
          end if;
        end if;
      end loop;
      foreach campo in array array['oportunidade_mapeada', 'abertura_ftd', 'conta_estrategica', 'experiencia_ecos', 'estande_bett', 'patrocinado_bett', 'validacao_pendente'] loop
        valor := lower(btrim(coalesce(linha ->> campo, '')));
        if valor <> '' and valor not in ('sim', 'não', 'nao') then
          erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Use Sim ou Não.'));
        end if;
      end loop;
      if nullif(btrim(coalesce(linha ->> 'confissao', '')), '') is not null and lower(btrim(linha ->> 'confissao')) not in ('católica', 'catolica', 'laica') then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'confissao', 'mensagem', 'Use Católica ou Laica.'));
      end if;
      if nullif(btrim(coalesce(linha ->> 'classe_matriz', '')), '') is not null and upper(btrim(linha ->> 'classe_matriz')) not in ('A','B','C','D','E') then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'classe_matriz', 'mensagem', 'Use uma classe de A a E.'));
      end if;
      if nullif(btrim(coalesce(linha ->> 'tipo_carteira', '')), '') is not null and lower(btrim(linha ->> 'tipo_carteira')) not in ('prospecção', 'prospeccao', 'base') then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'tipo_carteira', 'mensagem', 'Use Prospecção ou Base.'));
      end if;

      if nullif(btrim(coalesce(linha ->> 'codigo_territorio', '')), '') is null then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'codigo_territorio', 'mensagem', 'Campo obrigatório.'));
      else
        select territorio.id into territorio_id from public.territorios_comerciais territorio
        where upper(territorio.codigo) = upper(btrim(linha ->> 'codigo_territorio')) limit 1;
        if territorio_id is null then
          erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'codigo_territorio', 'mensagem', 'Território não encontrado.'));
        end if;
      end if;
      if nullif(btrim(coalesce(linha ->> 'matricula_consultor', '')), '') is null then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'matricula_consultor', 'mensagem', 'Campo obrigatório.'));
      else
        select perfil.id into consultor_id from public.perfis_usuarios perfil
        where upper(perfil.matricula_funcional) = upper(btrim(linha ->> 'matricula_consultor'))
          and perfil.ativo and perfil.situacao_comercial = 'active' limit 1;
        if consultor_id is null then
          erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'matricula_consultor', 'mensagem', 'Consultor ativo não encontrado.'));
        end if;
      end if;
      if nullif(btrim(coalesce(linha ->> 'nome_contato', '')), '') is null then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'nome_contato', 'mensagem', 'Informe o contato principal.'));
      end if;
      if nullif(btrim(coalesce(linha ->> 'email_contato', '')), '') is not null and btrim(linha ->> 'email_contato') !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'email_contato', 'mensagem', 'E-mail inválido.'));
      end if;
    end if;

    if jsonb_array_length(erros) > 0 then
      status_linha := 'Inválida'; invalidas := invalidas + 1;
    elsif escola_existente is not null then
      status_linha := 'Ignorada'; ignoradas := ignoradas + 1;
    else
      status_linha := 'Nova'; novas := novas + 1;
    end if;
    resultados := resultados || jsonb_build_array(jsonb_build_object(
      'linha', linha_numero,
      'status', status_linha,
      'nome_escola', coalesce(linha ->> 'nome_escola', linha ->> 'nome_fantasia', ''),
      'escola_existente_id', escola_existente,
      'erros', erros
    ));
  end loop;

  return jsonb_build_object(
    'valido', invalidas = 0,
    'total', total,
    'novas', novas,
    'ignoradas', ignoradas,
    'invalidas', invalidas,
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
  territorio_id uuid;
  consultor_id uuid;
  segmento_id uuid;
  codigo_escola text;
  classificacao text;
  total_alunos integer;
  ano integer;
  importadas integer := 0;
  segmento record;
begin
  -- A validação acontece novamente dentro da mesma transação da gravação.
  validacao := private.validar_importacao_escolas(p_linhas);
  if not (validacao ->> 'valido')::boolean then
    return validacao || jsonb_build_object('sucesso', false, 'importadas', 0);
  end if;

  for linha in select value from jsonb_array_elements(p_linhas) loop
    select item into validacao_linha
    from jsonb_array_elements(validacao -> 'linhas') item
    where (item ->> 'linha')::integer = private.inteiro_importacao_escolas(linha ->> 'linha')
    limit 1;
    if validacao_linha ->> 'status' <> 'Nova' then continue; end if;

    escola_id := gen_random_uuid();
    codigo_escola := 'ESC-' || upper(substr(replace(escola_id::text, '-', ''), 1, 8));
    if private.valor_booleano_importacao_escolas(linha ->> 'pertence_rede') then
      select id into rede_id from public.redes_ensino
      where upper(codigo) = upper(btrim(linha ->> 'codigo_rede')) and situacao = 'active' and arquivado_em is null limit 1;
    else
      select id into rede_id from public.redes_ensino
      where lower(nome) = 'independente' or lower(tipo_rede) = 'independente'
      order by case when lower(nome) = 'independente' then 0 else 1 end limit 1;
    end if;
    select id into territorio_id from public.territorios_comerciais where upper(codigo) = upper(btrim(linha ->> 'codigo_territorio')) limit 1;
    select id into consultor_id from public.perfis_usuarios
    where upper(matricula_funcional) = upper(btrim(linha ->> 'matricula_consultor')) and ativo and situacao_comercial = 'active' limit 1;

    total_alunos := coalesce(private.inteiro_importacao_escolas(linha ->> 'alunos_educacao_infantil'), 0)
      + coalesce(private.inteiro_importacao_escolas(linha ->> 'alunos_fundamental_anos_iniciais'), 0)
      + coalesce(private.inteiro_importacao_escolas(linha ->> 'alunos_fundamental_anos_finais'), 0)
      + coalesce(private.inteiro_importacao_escolas(linha ->> 'alunos_ensino_medio'), 0);
    ano := private.inteiro_importacao_escolas(linha ->> 'ano_letivo');

    insert into public.escolas (
      id, codigo_escola, nome_escola, razao_social, nome_fantasia, cnpj, codigo_sic, codigo_mec,
      segmento, porte, site, situacao_cadastro, rede_ensino_id, quantidade_alunos, criado_por, atualizado_por
    ) values (
      escola_id, codigo_escola, btrim(linha ->> 'nome_escola'), btrim(linha ->> 'razao_social'), btrim(linha ->> 'nome_fantasia'),
      nullif(regexp_replace(coalesce(linha ->> 'cnpj', ''), '\D', '', 'g'), ''), nullif(upper(btrim(linha ->> 'codigo_sic')), ''),
      nullif(upper(btrim(linha ->> 'codigo_mec')), ''), btrim(linha ->> 'segmento_educacional'), nullif(btrim(linha ->> 'porte'), ''),
      nullif(btrim(linha ->> 'site'), ''), private.situacao_importacao_escolas(linha ->> 'situacao_cadastro'), rede_id, total_alunos, auth.uid(), auth.uid()
    );

    classificacao := case lower(btrim(linha ->> 'segmento_comercial'))
      when 'premium' then 'premium' when 'popular' then 'popular' else 'intermediate' end;
    insert into public.perfis_comerciais_escolas (
      escola_id, classificacao, faixa_alunos, pontuacao_comercial, pontuacao_total, potencial, provincia, confissao,
      pertence_rede, nec, classe_matriz, estrategia, oportunidade_mapeada, abertura_ftd, plano_acao_ia,
      pontuacao_saude, temperatura_relacionamento, sinal_risco, potencial_crescimento, conta_estrategica,
      tipo_carteira, receita_liquida_atual, ativacao_sm_direto, experiencia_ecos, estande_bett,
      patrocinado_bett, validacao_pendente, criado_por, atualizado_por
    ) values (
      escola_id, classificacao, nullif(btrim(linha ->> 'faixa_alunos'), ''), private.inteiro_importacao_escolas(linha ->> 'pontuacao_comercial'),
      private.inteiro_importacao_escolas(linha ->> 'pontuacao_total'), nullif(btrim(linha ->> 'potencial'), ''), nullif(btrim(linha ->> 'provincia'), ''),
      case lower(btrim(coalesce(linha ->> 'confissao', ''))) when 'católica' then 'catholic' when 'catolica' then 'catholic' when 'laica' then 'secular' else null end,
      private.valor_booleano_importacao_escolas(linha ->> 'pertence_rede'), private.valor_booleano_importacao_escolas(linha ->> 'nec'),
      nullif(upper(btrim(linha ->> 'classe_matriz')), ''), nullif(btrim(linha ->> 'estrategia'), ''), private.valor_booleano_importacao_escolas(linha ->> 'oportunidade_mapeada'),
      private.valor_booleano_importacao_escolas(linha ->> 'abertura_ftd'), nullif(btrim(linha ->> 'plano_acao_ia'), ''),
      private.inteiro_importacao_escolas(linha ->> 'pontuacao_saude'), nullif(btrim(linha ->> 'temperatura_relacionamento'), ''),
      nullif(btrim(linha ->> 'sinal_risco'), ''), nullif(btrim(linha ->> 'potencial_crescimento'), ''),
      private.valor_booleano_importacao_escolas(linha ->> 'conta_estrategica'),
      case lower(btrim(coalesce(linha ->> 'tipo_carteira', ''))) when 'prospecção' then 'prospecting' when 'prospeccao' then 'prospecting' when 'base' then 'base' else null end,
      private.numero_importacao_escolas(linha ->> 'receita_liquida_atual'), private.numero_importacao_escolas(linha ->> 'ativacao_sm_direto'),
      private.valor_booleano_importacao_escolas(linha ->> 'experiencia_ecos'), private.valor_booleano_importacao_escolas(linha ->> 'estande_bett'),
      private.valor_booleano_importacao_escolas(linha ->> 'patrocinado_bett'), coalesce(private.valor_booleano_importacao_escolas(linha ->> 'validacao_pendente'), false),
      auth.uid(), auth.uid()
    );

    insert into public.enderecos_escolas (
      escola_id, tipo_endereco, cep, uf, municipio, logradouro, numero_logradouro, bairro, criado_por, atualizado_por
    ) values (
      escola_id, 'primary', nullif(regexp_replace(coalesce(linha ->> 'cep', ''), '\D', '', 'g'), ''), upper(btrim(linha ->> 'uf')),
      btrim(linha ->> 'municipio'), btrim(linha ->> 'logradouro'), nullif(btrim(linha ->> 'numero_logradouro'), ''),
      nullif(btrim(linha ->> 'bairro'), ''), auth.uid(), auth.uid()
    );

    for segmento in select * from (values
      ('educacao_infantil', 'alunos_educacao_infantil'),
      ('fundamental_anos_iniciais', 'alunos_fundamental_anos_iniciais'),
      ('fundamental_anos_finais', 'alunos_fundamental_anos_finais'),
      ('ensino_medio', 'alunos_ensino_medio')
    ) as dados(codigo, campo) loop
      select id into segmento_id from public.segmentos_ensino where codigo = segmento.codigo and situacao = 'active';
      insert into public.historico_matriculas_escolas (
        escola_id, ano_letivo, segmento_ensino_id, serie, quantidade_alunos, medido_em, origem, criado_por
      ) values (
        escola_id, ano, segmento_id, null, coalesce(private.inteiro_importacao_escolas(linha ->> segmento.campo), 0), now(), 'importacao_csv', auth.uid()
      );
    end loop;

    insert into public.contatos (
      escola_id, nome_completo, cargo, papel_relacionamento, telefone, email, principal,
      inicio_vigencia, fim_vigencia, criado_por, atualizado_por
    ) values (
      escola_id, btrim(linha ->> 'nome_contato'), nullif(btrim(linha ->> 'cargo_contato'), ''),
      nullif(btrim(linha ->> 'papel_relacionamento_contato'), ''), nullif(btrim(linha ->> 'telefone_contato'), ''),
      nullif(lower(btrim(linha ->> 'email_contato')), ''), true, now(), null, auth.uid(), auth.uid()
    );

    insert into public.vinculos_comerciais_escolas (
      escola_id, territorio_comercial_id, consultor_id, inicio_vigencia, fim_vigencia, motivo, origem, criado_por
    ) values (
      escola_id, territorio_id, consultor_id, clock_timestamp(), null, 'Importação em massa por CSV', 'importacao_csv', auth.uid()
    );
    importadas := importadas + 1;
  end loop;

  return validacao || jsonb_build_object('sucesso', true, 'importadas', importadas);
exception
  when unique_violation then
    raise exception using errcode = '23505', message = 'Outro cadastro utilizou um dos identificadores durante a importação. Valide o arquivo novamente.';
end;
$$;

revoke all on function public.validar_importacao_escolas_cadastro_mestre(jsonb) from public;
revoke all on function public.importar_escolas_cadastro_mestre(jsonb) from public;
revoke all on function private.validar_importacao_escolas(jsonb) from public;
grant execute on function public.validar_importacao_escolas_cadastro_mestre(jsonb) to authenticated;
grant execute on function public.importar_escolas_cadastro_mestre(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
