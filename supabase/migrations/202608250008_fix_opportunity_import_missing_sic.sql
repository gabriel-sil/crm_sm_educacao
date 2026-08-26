begin;

-- A rotina inicial usava um record genérico ao procurar a escola. Em linhas
-- sem SIC correspondente, o PostgreSQL não permite ler campos desse record.
-- IDs e nomes escalares tornam a validação segura para linhas ignoradas.
create or replace function private.validacao_importacao_oportunidades_segura(p_linhas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item jsonb; linha integer; sic text; carteira text; etapa text; codigo text; chave text;
  escola_id uuid; escola_nome text; quantidade_escolas integer; administrador_id uuid;
  erros jsonb; avisos jsonb; linhas jsonb := '[]'::jsonb;
  novas integer := 0; ignoradas integer := 0; avisos_total integer := 0;
begin
  select id into administrador_id from public.perfis_usuarios
  where ativo and codigo_papel_acesso = 'admin' and lower(nome_completo) = 'administrador crm'
  order by criado_em, id limit 1;
  for item in select value from jsonb_array_elements(coalesce(p_linhas, '[]'::jsonb)) loop
    linha := coalesce(nullif(item ->> 'linha', '')::integer, 0);
    sic := upper(btrim(coalesce(item ->> 'sic', '')));
    carteira := lower(btrim(coalesce(item ->> 'tipo_carteira', '')));
    etapa := lower(btrim(coalesce(item ->> 'fase_pipeline', '')));
    codigo := upper(btrim(coalesce(item ->> 'codigo_territorio', '')));
    chave := nullif(btrim(coalesce(item ->> 'chave_origem_importacao', '')), '');
    escola_id := null; escola_nome := null; erros := '[]'::jsonb; avisos := '[]'::jsonb;
    if sic = '' then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'SIC', 'mensagem', 'SIC ausente; a oportunidade foi ignorada.')); end if;
    if carteira not in ('prospecting', 'base') then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Tipo de Carteira', 'mensagem', 'Carteira ausente ou não reconhecida; a oportunidade foi ignorada.')); end if;
    if etapa not in ('proposta','negociacao','contrato','ganho','perdido','aguardando_assinatura','contrato_assinado','declinado_perdido') then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Fase do Pipeline', 'mensagem', 'Etapa ausente ou não reconhecida; a oportunidade foi ignorada.')); end if;
    if codigo = '' then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Código', 'mensagem', 'Código de território ausente; a oportunidade foi ignorada.')); end if;
    if chave is null then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'origem', 'mensagem', 'Chave de origem ausente; a oportunidade foi ignorada.')); end if;
    if erros = '[]'::jsonb then
      select count(*) into quantidade_escolas from public.escolas where upper(codigo_sic) = sic and arquivado_em is null;
      select id, nome_escola into escola_id, escola_nome from public.escolas where upper(codigo_sic) = sic and arquivado_em is null order by criado_em, id limit 1;
      if escola_id is null then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'SIC', 'mensagem', 'Nenhuma escola ativa foi encontrada para este SIC; a oportunidade foi ignorada.'));
      elsif quantidade_escolas > 1 then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'SIC', 'mensagem', 'Há mais de uma escola com este SIC; foi usada a mais antiga.'));
      end if;
      if exists (select 1 from public.oportunidades where chave_origem_importacao = chave) then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'origem', 'mensagem', 'Esta combinação já foi importada e não será duplicada.'));
      end if;
      if not exists (select 1 from public.territorios_comerciais where upper(territorios_comerciais.codigo) = codigo) then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Código', 'mensagem', 'O território será criado na classificação Importação.'));
      end if;
    end if;
    if administrador_id is null then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Administrador CRM', 'mensagem', 'Não existe um Administrador CRM ativo para receber oportunidades sem responsável comercial.')); end if;
    if erros <> '[]'::jsonb then
      ignoradas := ignoradas + 1;
      linhas := linhas || jsonb_build_array(jsonb_build_object('linha', linha, 'status', 'Ignorada', 'nome_escola', coalesce(escola_nome, ''), 'erros', erros, 'avisos', avisos));
    elsif exists (select 1 from public.oportunidades where chave_origem_importacao = chave) then
      ignoradas := ignoradas + 1; avisos_total := avisos_total + jsonb_array_length(avisos);
      linhas := linhas || jsonb_build_array(jsonb_build_object('linha', linha, 'status', 'Ignorada', 'nome_escola', escola_nome, 'erros', '[]'::jsonb, 'avisos', avisos));
    else
      novas := novas + 1; avisos_total := avisos_total + jsonb_array_length(avisos);
      linhas := linhas || jsonb_build_array(jsonb_build_object('linha', linha, 'status', 'Nova', 'nome_escola', escola_nome, 'erros', '[]'::jsonb, 'avisos', avisos));
    end if;
  end loop;
  return jsonb_build_object('valido', administrador_id is not null, 'total', jsonb_array_length(coalesce(p_linhas, '[]'::jsonb)), 'novas', novas, 'ignoradas', ignoradas, 'invalidas', 0, 'avisos_total', avisos_total, 'linhas', linhas);
end;
$$;

create or replace function public.validar_importacao_oportunidades(p_linhas jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or not public.pode_gerenciar_dados_mestres() then raise exception using errcode = '42501', message = 'A importação de oportunidades exige permissão administrativa de dados mestres'; end if;
  if jsonb_typeof(coalesce(p_linhas, '[]'::jsonb)) <> 'array' or jsonb_array_length(p_linhas) > 10000 then raise exception using errcode = '22023', message = 'Envie uma lista de até 10.000 oportunidades'; end if;
  return private.validacao_importacao_oportunidades_segura(p_linhas);
end;
$$;

create or replace function public.importar_oportunidades(p_linhas jsonb, p_nome_arquivo text default 'Oportunidades.xlsx')
returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  validacao jsonb; item jsonb; escola_id uuid; escola_nome text; funil_id uuid; etapa_id uuid; etapa_codigo text;
  territorio_id uuid; consultor_id uuid; administrador_id uuid; regiao_id uuid; vertical_id uuid; lote_id uuid; oportunidade_id uuid;
  codigo text; chave text; importadas integer := 0;
begin
  if auth.uid() is null or not public.pode_gerenciar_dados_mestres() then raise exception using errcode = '42501', message = 'A importação de oportunidades exige permissão administrativa de dados mestres'; end if;
  validacao := public.validar_importacao_oportunidades(p_linhas);
  if not coalesce((validacao ->> 'valido')::boolean, false) then return validacao || jsonb_build_object('sucesso', false, 'importadas', 0); end if;
  insert into public.lotes_importacao_oportunidades (nome_arquivo, total_linhas, total_ignoradas, criado_por)
  values (coalesce(nullif(btrim(p_nome_arquivo), ''), 'Oportunidades.xlsx'), (validacao ->> 'total')::integer, (validacao ->> 'ignoradas')::integer, auth.uid()) returning id into lote_id;
  select id into administrador_id from public.perfis_usuarios where ativo and codigo_papel_acesso = 'admin' and lower(nome_completo) = 'administrador crm' order by criado_em, id limit 1;
  for item in select value from jsonb_array_elements(p_linhas) loop
    chave := nullif(btrim(item ->> 'chave_origem_importacao'), '');
    if chave is null or exists (select 1 from public.oportunidades where chave_origem_importacao = chave) then continue; end if;
    escola_id := null; escola_nome := null;
    select id, nome_escola into escola_id, escola_nome from public.escolas where upper(codigo_sic) = upper(btrim(item ->> 'sic')) and arquivado_em is null order by criado_em, id limit 1;
    if escola_id is null then continue; end if;
    select id into funil_id from public.funis_comerciais where codigo = lower(btrim(item ->> 'tipo_carteira')) limit 1;
    select id, codigo into etapa_id, etapa_codigo from public.etapas_funis where funil_comercial_id = funil_id and codigo = lower(btrim(item ->> 'fase_pipeline')) limit 1;
    codigo := upper(btrim(item ->> 'codigo_territorio'));
    if funil_id is null or etapa_id is null or codigo = '' then continue; end if;
    select id into territorio_id from public.territorios_comerciais where upper(territorios_comerciais.codigo) = codigo order by criado_em, id limit 1;
    if territorio_id is null then
      select id into regiao_id from public.regioes_comerciais where lower(nome) = 'importação' order by criado_em, id limit 1;
      if regiao_id is null then insert into public.regioes_comerciais (codigo, nome) values ('IMPORTACAO', 'Importação') returning id into regiao_id; end if;
      select id into vertical_id from public.verticais_negocio where lower(vertical) = 'importação' order by criado_em, id limit 1;
      if vertical_id is null then insert into public.verticais_negocio (vertical) values ('Importação') returning id into vertical_id; end if;
      insert into public.territorios_comerciais (codigo, nome, regiao_comercial_id, vertical_negocio_id, criado_por, atualizado_por)
      values (codigo, 'Território importado — ' || codigo, regiao_id, vertical_id, auth.uid(), auth.uid()) on conflict (codigo) do update set codigo = excluded.codigo returning id into territorio_id;
    end if;
    select vinculo.consultor_id into consultor_id from public.vinculos_comerciais_escolas vinculo join public.perfis_usuarios perfil on perfil.id = vinculo.consultor_id and perfil.ativo and perfil.situacao_comercial = 'active'
    where vinculo.escola_id = escola_id and vinculo.inicio_vigencia <= now() and (vinculo.fim_vigencia is null or vinculo.fim_vigencia > now()) order by vinculo.inicio_vigencia desc, vinculo.id desc limit 1;
    consultor_id := coalesce(consultor_id, administrador_id);
    insert into public.oportunidades (numero, escola_id, funil_comercial_id, etapa_funil_id, consultor_responsavel_id, territorio_comercial_id, tipo_oportunidade, titulo, valor, probabilidade, criado_por, atualizado_por, chave_origem_importacao, lote_importacao_id)
    values ('IMP-' || upper(substr(md5(chave), 1, 20)), escola_id, funil_id, etapa_id, consultor_id, territorio_id, 'new_sale', 'Oportunidade importada — ' || escola_nome, 0,
      case etapa_codigo when 'proposta' then .10 when 'negociacao' then .25 when 'contrato' then .45 when 'ganho' then .65 when 'perdido' then .80 when 'aguardando_assinatura' then .90 when 'contrato_assinado' then 1 else 0 end,
      auth.uid(), auth.uid(), chave, lote_id) on conflict (chave_origem_importacao) do nothing returning id into oportunidade_id;
    if oportunidade_id is not null then
      insert into public.historico_etapas_oportunidades (oportunidade_id, etapa_destino_id, motivo, metadados, alterado_por)
      values (oportunidade_id, etapa_id, 'Carga inicial via XLSX', jsonb_build_object('origem', 'Oportunidades.xlsx', 'linha', item ->> 'linha', 'territorio', codigo), auth.uid());
      importadas := importadas + 1;
    end if;
  end loop;
  update public.lotes_importacao_oportunidades set total_importadas = importadas where id = lote_id;
  return validacao || jsonb_build_object('sucesso', true, 'importadas', importadas, 'lote_importacao_id', lote_id);
end;
$$;

grant execute on function public.validar_importacao_oportunidades(jsonb) to authenticated;
grant execute on function public.importar_oportunidades(jsonb, text) to authenticated;
notify pgrst, 'reload schema';
commit;
