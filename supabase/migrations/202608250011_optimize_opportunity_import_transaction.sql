begin;

create or replace function public.importar_oportunidades(p_linhas jsonb, p_nome_arquivo text default 'Oportunidades.xlsx')
returns jsonb language plpgsql security definer set search_path = public, pg_temp set statement_timeout = '120s' as $$
declare
  validacao jsonb; administrador_id uuid; regiao_id uuid; vertical_id uuid; lote_id uuid; importadas integer := 0;
begin
  if auth.uid() is null or not public.pode_gerenciar_dados_mestres() then raise exception using errcode = '42501', message = 'A importação de oportunidades exige permissão administrativa de dados mestres'; end if;
  validacao := public.validar_importacao_oportunidades(p_linhas);
  if not coalesce((validacao ->> 'valido')::boolean, false) then return validacao || jsonb_build_object('sucesso', false, 'importadas', 0); end if;
  insert into public.lotes_importacao_oportunidades (nome_arquivo, total_linhas, total_ignoradas, criado_por)
  values (coalesce(nullif(btrim(p_nome_arquivo), ''), 'Oportunidades.xlsx'), (validacao ->> 'total')::integer, (validacao ->> 'ignoradas')::integer, auth.uid()) returning id into lote_id;
  select perfil.id into administrador_id from public.perfis_usuarios perfil where perfil.ativo and perfil.codigo_papel_acesso = 'admin' and lower(perfil.nome_completo) = 'administrador crm' order by perfil.criado_em, perfil.id limit 1;
  select regiao.id into regiao_id from public.regioes_comerciais regiao where lower(regiao.nome) = 'importação' order by regiao.criado_em, regiao.id limit 1;
  if regiao_id is null then insert into public.regioes_comerciais (codigo, nome) values ('IMPORTACAO', 'Importação') on conflict (codigo) do nothing; select regiao.id into regiao_id from public.regioes_comerciais regiao where lower(regiao.nome) = 'importação' order by regiao.criado_em, regiao.id limit 1; end if;
  select vertical.id into vertical_id from public.verticais_negocio vertical where lower(vertical.vertical) = 'importação' order by vertical.criado_em, vertical.id limit 1;
  if vertical_id is null then insert into public.verticais_negocio (vertical) values ('Importação') on conflict (vertical) do nothing; select vertical.id into vertical_id from public.verticais_negocio vertical where lower(vertical.vertical) = 'importação' order by vertical.criado_em, vertical.id limit 1; end if;
  with origem as (
    select * from jsonb_to_recordset(p_linhas) as linha(linha integer, sic text, tipo_carteira text, fase_pipeline text, codigo_territorio text, chave_origem_importacao text)
  ), candidatos as (
    select distinct upper(btrim(origem.codigo_territorio)) as codigo
    from origem
    join lateral (select id from public.escolas escola where upper(escola.codigo_sic) = upper(btrim(origem.sic)) and escola.arquivado_em is null order by escola.criado_em, escola.id limit 1) escola on true
    join public.funis_comerciais funil on funil.codigo = lower(btrim(origem.tipo_carteira))
    join public.etapas_funis etapa on etapa.funil_comercial_id = funil.id and etapa.codigo = lower(btrim(origem.fase_pipeline))
    where btrim(coalesce(origem.codigo_territorio, '')) <> '' and not exists (select 1 from public.oportunidades oportunidade where oportunidade.chave_origem_importacao = origem.chave_origem_importacao)
  )
  insert into public.territorios_comerciais (codigo, nome, regiao_comercial_id, vertical_negocio_id, criado_por, atualizado_por)
  select candidatos.codigo, 'Território importado — ' || candidatos.codigo, regiao_id, vertical_id, auth.uid(), auth.uid()
  from candidatos left join public.territorios_comerciais territorio on upper(territorio.codigo) = candidatos.codigo
  where territorio.id is null
  on conflict (codigo) do nothing;
  with origem as (
    select * from jsonb_to_recordset(p_linhas) as linha(linha integer, sic text, tipo_carteira text, fase_pipeline text, codigo_territorio text, chave_origem_importacao text)
  ), candidatos as (
    select origem.linha, origem.chave_origem_importacao, escola.id as escola_id, escola.nome_escola, funil.id as funil_id, etapa.id as etapa_id, etapa.codigo as etapa_codigo, territorio.id as territorio_id,
      coalesce(vinculo.consultor_id, administrador_id) as consultor_id, upper(btrim(origem.codigo_territorio)) as codigo_territorio
    from origem
    join lateral (select id, nome_escola from public.escolas escola where upper(escola.codigo_sic) = upper(btrim(origem.sic)) and escola.arquivado_em is null order by escola.criado_em, escola.id limit 1) escola on true
    join public.funis_comerciais funil on funil.codigo = lower(btrim(origem.tipo_carteira))
    join public.etapas_funis etapa on etapa.funil_comercial_id = funil.id and etapa.codigo = lower(btrim(origem.fase_pipeline))
    join public.territorios_comerciais territorio on upper(territorio.codigo) = upper(btrim(origem.codigo_territorio))
    left join lateral (
      select relacao.consultor_id from public.vinculos_comerciais_escolas relacao join public.perfis_usuarios perfil on perfil.id = relacao.consultor_id and perfil.ativo and perfil.situacao_comercial = 'active'
      where relacao.escola_id = escola.id and relacao.inicio_vigencia <= now() and (relacao.fim_vigencia is null or relacao.fim_vigencia > now()) order by relacao.inicio_vigencia desc, relacao.id desc limit 1
    ) vinculo on true
    where btrim(coalesce(origem.codigo_territorio, '')) <> '' and not exists (select 1 from public.oportunidades oportunidade where oportunidade.chave_origem_importacao = origem.chave_origem_importacao)
  ), inseridas as (
    insert into public.oportunidades (numero, escola_id, funil_comercial_id, etapa_funil_id, consultor_responsavel_id, territorio_comercial_id, tipo_oportunidade, titulo, valor, probabilidade, criado_por, atualizado_por, chave_origem_importacao, lote_importacao_id)
    select 'IMP-' || upper(substr(md5(chave_origem_importacao), 1, 20)), escola_id, funil_id, etapa_id, consultor_id, territorio_id, 'new_sale', 'Oportunidade importada — ' || nome_escola, 0,
      case etapa_codigo when 'proposta' then .10 when 'negociacao' then .25 when 'contrato' then .45 when 'ganho' then .65 when 'perdido' then .80 when 'aguardando_assinatura' then .90 when 'contrato_assinado' then 1 else 0 end,
      auth.uid(), auth.uid(), chave_origem_importacao, lote_id
    from candidatos on conflict (chave_origem_importacao) do nothing returning id, etapa_funil_id
  ), historico as (
    insert into public.historico_etapas_oportunidades (oportunidade_id, etapa_destino_id, motivo, metadados, alterado_por)
    select inseridas.id, inseridas.etapa_funil_id, 'Carga inicial via XLSX', jsonb_build_object('origem', 'Oportunidades.xlsx'), auth.uid() from inseridas returning 1
  ) select count(*) into importadas from historico;
  update public.lotes_importacao_oportunidades set total_importadas = importadas where id = lote_id;
  return validacao || jsonb_build_object('sucesso', true, 'importadas', importadas, 'lote_importacao_id', lote_id);
end;
$$;

notify pgrst, 'reload schema';
commit;
