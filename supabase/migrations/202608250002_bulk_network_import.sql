begin;

create or replace function private.validar_importacao_redes(p_linhas jsonb)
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
  v_codigo text;
  rede_existente uuid;
  duplicadas integer;
  total integer := coalesce(jsonb_array_length(p_linhas), 0);
  novas integer := 0;
  ignoradas integer := 0;
  invalidas integer := 0;
  campo text;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Sessão autenticada necessária para importar redes';
  end if;
  if jsonb_typeof(p_linhas) <> 'array' then
    raise exception using errcode = '22023', message = 'A importação deve conter uma lista de redes';
  end if;
  if total < 1 or total > 500 then
    raise exception using errcode = '22023', message = 'A importação deve conter entre 1 e 500 redes';
  end if;

  for item in select value, ordinality from jsonb_array_elements(p_linhas) with ordinality loop
    linha := item.value;
    linha_numero := case when coalesce(linha ->> 'linha', '') ~ '^[0-9]+$' then (linha ->> 'linha')::integer else item.ordinality::integer + 1 end;
    erros := '[]'::jsonb;
    rede_existente := null;
    v_codigo := nullif(btrim(linha ->> 'codigo_rede'), '');

    if coalesce(linha ->> 'versao_template', '') <> '1' then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'versao_template', 'mensagem', 'Use a versão 1 do modelo.'));
    end if;
    foreach campo in array array['codigo_rede', 'nome_rede', 'tipo_rede'] loop
      if nullif(btrim(coalesce(linha ->> campo, '')), '') is null then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', campo, 'mensagem', 'Campo obrigatório.'));
      end if;
    end loop;
    if v_codigo is not null then
      select count(*)::integer into duplicadas
      from jsonb_array_elements(p_linhas) outra
      where upper(nullif(btrim(coalesce(outra ->> 'codigo_rede', '')), '')) = upper(v_codigo);
      if duplicadas > 1 then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'codigo_rede', 'mensagem', 'Código repetido dentro do arquivo.'));
      end if;
      select rede.id into rede_existente
      from public.redes_ensino rede
      where upper(rede.codigo) = upper(v_codigo)
      limit 1;
    end if;
    if lower(btrim(coalesce(linha ->> 'nome_rede', ''))) = 'independente'
       and lower(btrim(coalesce(linha ->> 'tipo_rede', ''))) = 'independente' then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha_numero, 'campo', 'nome_rede', 'mensagem', 'A rede técnica Independente é reservada pelo sistema.'));
    end if;

    if jsonb_array_length(erros) > 0 then
      status_linha := 'Inválida'; invalidas := invalidas + 1;
    elsif rede_existente is not null then
      status_linha := 'Ignorada'; ignoradas := ignoradas + 1;
    else
      status_linha := 'Nova'; novas := novas + 1;
    end if;
    resultados := resultados || jsonb_build_array(jsonb_build_object(
      'linha', linha_numero,
      'status', status_linha,
      'nome_rede', coalesce(linha ->> 'nome_rede', ''),
      'rede_existente_id', rede_existente,
      'erros', erros
    ));
  end loop;

  return jsonb_build_object('valido', invalidas = 0, 'total', total, 'novas', novas, 'ignoradas', ignoradas, 'invalidas', invalidas, 'linhas', resultados);
end;
$$;

create or replace function public.validar_importacao_redes_cadastro_mestre(p_linhas jsonb)
returns jsonb
language sql
security definer
set search_path = public, private, pg_temp
as $$ select private.validar_importacao_redes(p_linhas); $$;

create or replace function public.importar_redes_cadastro_mestre(p_linhas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  validacao jsonb;
  linha jsonb;
  validacao_linha jsonb;
  importadas integer := 0;
begin
  validacao := private.validar_importacao_redes(p_linhas);
  if not (validacao ->> 'valido')::boolean then
    return validacao || jsonb_build_object('sucesso', false, 'importadas', 0);
  end if;

  for linha in select value from jsonb_array_elements(p_linhas) loop
    select item into validacao_linha
    from jsonb_array_elements(validacao -> 'linhas') item
    where (item ->> 'linha')::integer = case when coalesce(linha ->> 'linha', '') ~ '^[0-9]+$' then (linha ->> 'linha')::integer else null end
    limit 1;
    if validacao_linha ->> 'status' <> 'Nova' then continue; end if;

    insert into public.redes_ensino (
      codigo, nome, tipo_rede, congregacao, codigo_municipio, complemento,
      microrregiao, mesorregiao, descricao, observacoes, situacao, criado_por, atualizado_por
    ) values (
      btrim(linha ->> 'codigo_rede'), btrim(linha ->> 'nome_rede'), btrim(linha ->> 'tipo_rede'),
      nullif(btrim(linha ->> 'congregacao'), ''), nullif(btrim(linha ->> 'codigo_municipio'), ''),
      nullif(btrim(linha ->> 'complemento'), ''), nullif(btrim(linha ->> 'microrregiao'), ''),
      nullif(btrim(linha ->> 'mesorregiao'), ''), nullif(btrim(linha ->> 'descricao'), ''),
      nullif(btrim(linha ->> 'observacoes'), ''), 'active', auth.uid(), auth.uid()
    );
    importadas := importadas + 1;
  end loop;

  return validacao || jsonb_build_object('sucesso', true, 'importadas', importadas);
exception
  when unique_violation then
    raise exception using errcode = '23505', message = 'Outro cadastro utilizou um código de rede durante a importação. Valide o arquivo novamente.';
end;
$$;

revoke all on function public.validar_importacao_redes_cadastro_mestre(jsonb) from public;
revoke all on function public.importar_redes_cadastro_mestre(jsonb) from public;
revoke all on function private.validar_importacao_redes(jsonb) from public;
grant execute on function public.validar_importacao_redes_cadastro_mestre(jsonb) to authenticated;
grant execute on function public.importar_redes_cadastro_mestre(jsonb) to authenticated;

notify pgrst, 'reload schema';

commit;
