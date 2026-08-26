begin;

-- O território passa a ser uma propriedade da oportunidade. Registros antigos
-- continuam usando o vínculo comercial vigente da escola pela visão abaixo.
alter table public.oportunidades
  add column if not exists territorio_comercial_id uuid references public.territorios_comerciais(id),
  add column if not exists chave_origem_importacao text,
  add column if not exists lote_importacao_id uuid;

create table if not exists public.lotes_importacao_oportunidades (
  id uuid primary key default gen_random_uuid(),
  nome_arquivo text not null default 'Oportunidades.xlsx',
  total_linhas integer not null,
  total_importadas integer not null default 0,
  total_ignoradas integer not null default 0,
  criado_por uuid references public.perfis_usuarios(id) on delete set null,
  criado_em timestamptz not null default now()
);

alter table public.oportunidades
  drop constraint if exists chave_estrangeira_oportunidades_lote_importacao_id;
alter table public.oportunidades
  add constraint chave_estrangeira_oportunidades_lote_importacao_id
  foreign key (lote_importacao_id) references public.lotes_importacao_oportunidades(id) on delete set null;

create unique index if not exists indice_unico_oportunidades_chave_origem_importacao
  on public.oportunidades (chave_origem_importacao)
  where chave_origem_importacao is not null;
create index if not exists indice_oportunidades_territorio_comercial_id
  on public.oportunidades (territorio_comercial_id)
  where territorio_comercial_id is not null;

-- Mantém o contrato usado pela interface e prioriza o território registrado
-- diretamente na oportunidade, preservando o vínculo da escola como fallback.
create or replace view public.v_cartoes_funil
with (security_invoker = true)
as
select
  oportunidade.id,
  oportunidade.numero,
  oportunidade.titulo,
  oportunidade.descricao,
  oportunidade.valor,
  oportunidade.probabilidade,
  oportunidade.proxima_reuniao_em,
  oportunidade.previsao_fechamento_em,
  oportunidade.fechado_em,
  oportunidade.convertido_em,
  oportunidade.criado_em,
  oportunidade.atualizado_em,
  oportunidade.tipo_oportunidade,
  oportunidade.oportunidade_origem_id,
  funil.codigo as codigo_funil,
  funil.nome as nome_funil,
  etapa.codigo as codigo_etapa,
  etapa.nome as nome_etapa,
  etapa.cor as cor_etapa,
  etapa.ordem_exibicao as ordem_etapa,
  escola.id as escola_id,
  escola.codigo_escola,
  escola.nome_escola,
  escola.cnpj,
  escola.site,
  consultor.id as consultor_id,
  consultor.nome_completo as nome_consultor,
  consultor.email_corporativo as email_consultor,
  coalesce(oportunidade.territorio_comercial_id, vinculo_comercial.territorio_comercial_id) as territorio_comercial_id,
  territorio.codigo as codigo_territorio,
  territorio.nome as nome_territorio,
  rede.id as rede_ensino_id,
  rede.codigo as codigo_rede,
  rede.nome as nome_rede
from public.oportunidades oportunidade
join public.funis_comerciais funil on funil.id = oportunidade.funil_comercial_id
join public.etapas_funis etapa on etapa.id = oportunidade.etapa_funil_id
join public.escolas escola on escola.id = oportunidade.escola_id
join public.perfis_usuarios consultor on consultor.id = oportunidade.consultor_responsavel_id
left join public.vinculos_comerciais_escolas vinculo_comercial
  on vinculo_comercial.escola_id = escola.id
 and vinculo_comercial.inicio_vigencia <= now()
 and (vinculo_comercial.fim_vigencia is null or vinculo_comercial.fim_vigencia > now())
left join public.territorios_comerciais territorio
  on territorio.id = coalesce(oportunidade.territorio_comercial_id, vinculo_comercial.territorio_comercial_id)
join public.redes_ensino rede on rede.id = escola.rede_ensino_id
where oportunidade.arquivado_em is null;

create or replace function private.validacao_importacao_oportunidades(p_linhas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item jsonb;
  linha integer;
  sic text;
  carteira text;
  etapa text;
  codigo_territorio text;
  chave text;
  escola public.escolas%rowtype;
  quantidade_escolas integer;
  erros jsonb;
  avisos jsonb;
  linhas jsonb := '[]'::jsonb;
  novas integer := 0;
  ignoradas integer := 0;
  invalidas integer := 0;
  avisos_total integer := 0;
  administrador_id uuid;
begin
  select perfil.id into administrador_id
  from public.perfis_usuarios perfil
  where perfil.ativo
    and perfil.codigo_papel_acesso = 'admin'
    and lower(perfil.nome_completo) = 'administrador crm'
  order by perfil.criado_em, perfil.id
  limit 1;

  for item in select value from jsonb_array_elements(coalesce(p_linhas, '[]'::jsonb)) loop
    linha := coalesce(nullif(item ->> 'linha', '')::integer, 0);
    sic := upper(btrim(coalesce(item ->> 'sic', '')));
    carteira := lower(btrim(coalesce(item ->> 'tipo_carteira', '')));
    etapa := lower(btrim(coalesce(item ->> 'fase_pipeline', '')));
    codigo_territorio := upper(btrim(coalesce(item ->> 'codigo_territorio', '')));
    chave := nullif(btrim(coalesce(item ->> 'chave_origem_importacao', '')), '');
    erros := '[]'::jsonb;
    avisos := '[]'::jsonb;
    escola := null;

    if sic = '' then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'SIC', 'mensagem', 'SIC ausente; a oportunidade foi ignorada.')); end if;
    if carteira not in ('prospecting', 'base') then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Tipo de Carteira', 'mensagem', 'Carteira ausente ou não reconhecida; a oportunidade foi ignorada.')); end if;
    if etapa not in ('proposta','negociacao','contrato','ganho','perdido','aguardando_assinatura','contrato_assinado','declinado_perdido') then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Fase do Pipeline', 'mensagem', 'Etapa ausente ou não reconhecida; a oportunidade foi ignorada.')); end if;
    if codigo_territorio = '' then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Código', 'mensagem', 'Código de território ausente; a oportunidade foi ignorada.')); end if;
    if chave is null then erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'origem', 'mensagem', 'Chave de origem ausente; a oportunidade foi ignorada.')); end if;

    if erros = '[]'::jsonb then
      select count(*) into quantidade_escolas
      from public.escolas candidata
      where upper(candidata.codigo_sic) = sic and candidata.arquivado_em is null;
      select candidata.id, candidata.nome_escola into escola
      from public.escolas candidata
      where upper(candidata.codigo_sic) = sic and candidata.arquivado_em is null
      order by candidata.criado_em asc, candidata.id asc
      limit 1;
      if escola.id is null then
        erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'SIC', 'mensagem', 'Nenhuma escola ativa foi encontrada para este SIC; a oportunidade foi ignorada.'));
      elsif quantidade_escolas > 1 then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'SIC', 'mensagem', 'Há mais de uma escola com este SIC; foi usada a mais antiga.'));
      end if;
      if exists (select 1 from public.oportunidades oportunidade where oportunidade.chave_origem_importacao = chave) then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'origem', 'mensagem', 'Esta combinação já foi importada e não será duplicada.'));
      end if;
      if not exists (select 1 from public.territorios_comerciais territorio where upper(territorio.codigo) = codigo_territorio) then
        avisos := avisos || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Código', 'mensagem', 'O território será criado na classificação Importação.'));
      end if;
    end if;

    if administrador_id is null then
      erros := erros || jsonb_build_array(jsonb_build_object('linha', linha, 'campo', 'Administrador CRM', 'mensagem', 'Não existe um Administrador CRM ativo para receber oportunidades sem responsável comercial.'));
    end if;

    if erros <> '[]'::jsonb then
      ignoradas := ignoradas + 1;
      linhas := linhas || jsonb_build_array(jsonb_build_object('linha', linha, 'status', 'Ignorada', 'nome_escola', coalesce(escola.nome_escola, ''), 'erros', erros, 'avisos', avisos));
    elsif exists (select 1 from public.oportunidades oportunidade where oportunidade.chave_origem_importacao = chave) then
      ignoradas := ignoradas + 1;
      avisos_total := avisos_total + jsonb_array_length(avisos);
      linhas := linhas || jsonb_build_array(jsonb_build_object('linha', linha, 'status', 'Ignorada', 'nome_escola', escola.nome_escola, 'erros', '[]'::jsonb, 'avisos', avisos));
    else
      novas := novas + 1;
      avisos_total := avisos_total + jsonb_array_length(avisos);
      linhas := linhas || jsonb_build_array(jsonb_build_object('linha', linha, 'status', 'Nova', 'nome_escola', escola.nome_escola, 'erros', '[]'::jsonb, 'avisos', avisos));
    end if;
  end loop;
  return jsonb_build_object('valido', administrador_id is not null, 'total', jsonb_array_length(coalesce(p_linhas, '[]'::jsonb)), 'novas', novas, 'ignoradas', ignoradas, 'invalidas', invalidas, 'avisos_total', avisos_total, 'linhas', linhas);
end;
$$;

create or replace function public.validar_importacao_oportunidades(p_linhas jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.pode_gerenciar_dados_mestres() then
    raise exception using errcode = '42501', message = 'A importação de oportunidades exige permissão administrativa de dados mestres';
  end if;
  if jsonb_typeof(coalesce(p_linhas, '[]'::jsonb)) <> 'array' or jsonb_array_length(p_linhas) > 10000 then
    raise exception using errcode = '22023', message = 'Envie uma lista de até 10.000 oportunidades';
  end if;
  return private.validacao_importacao_oportunidades(p_linhas);
end;
$$;

create or replace function public.importar_oportunidades(p_linhas jsonb, p_nome_arquivo text default 'Oportunidades.xlsx')
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  validacao jsonb;
  item jsonb;
  escola public.escolas%rowtype;
  funil record;
  etapa record;
  territorio_id uuid;
  consultor_id uuid;
  administrador_id uuid;
  regiao_id uuid;
  vertical_id uuid;
  lote_id uuid;
  oportunidade_id uuid;
  importadas integer := 0;
  codigo_territorio text;
  chave text;
begin
  if auth.uid() is null or not public.pode_gerenciar_dados_mestres() then
    raise exception using errcode = '42501', message = 'A importação de oportunidades exige permissão administrativa de dados mestres';
  end if;
  validacao := public.validar_importacao_oportunidades(p_linhas);
  if not coalesce((validacao ->> 'valido')::boolean, false) then
    return validacao || jsonb_build_object('sucesso', false, 'importadas', 0);
  end if;
  insert into public.lotes_importacao_oportunidades (nome_arquivo, total_linhas, total_ignoradas, criado_por)
  values (coalesce(nullif(btrim(p_nome_arquivo), ''), 'Oportunidades.xlsx'), (validacao ->> 'total')::integer, (validacao ->> 'ignoradas')::integer, auth.uid())
  returning id into lote_id;

  select perfil.id into administrador_id from public.perfis_usuarios perfil
  where perfil.ativo and perfil.codigo_papel_acesso = 'admin' and lower(perfil.nome_completo) = 'administrador crm'
  order by perfil.criado_em, perfil.id limit 1;

  for item in select value from jsonb_array_elements(p_linhas) loop
    chave := nullif(btrim(item ->> 'chave_origem_importacao'), '');
    if chave is null or exists (select 1 from public.oportunidades oportunidade where oportunidade.chave_origem_importacao = chave) then continue; end if;
    select candidata.id, candidata.nome_escola into escola from public.escolas candidata
    where upper(candidata.codigo_sic) = upper(btrim(item ->> 'sic')) and candidata.arquivado_em is null
    order by candidata.criado_em asc, candidata.id asc limit 1;
    if escola.id is null then continue; end if;
    select * into funil from public.funis_comerciais where codigo = lower(btrim(item ->> 'tipo_carteira')) limit 1;
    select * into etapa from public.etapas_funis where funil_comercial_id = funil.id and codigo = lower(btrim(item ->> 'fase_pipeline')) limit 1;
    codigo_territorio := upper(btrim(item ->> 'codigo_territorio'));
    if funil.id is null or etapa.id is null or codigo_territorio = '' then continue; end if;

    select territorio.id into territorio_id from public.territorios_comerciais territorio where upper(territorio.codigo) = codigo_territorio order by territorio.criado_em, territorio.id limit 1;
    if territorio_id is null then
      select regiao.id into regiao_id from public.regioes_comerciais regiao where lower(regiao.nome) = 'importação' order by regiao.criado_em, regiao.id limit 1;
      if regiao_id is null then insert into public.regioes_comerciais (codigo, nome) values ('IMPORTACAO', 'Importação') returning id into regiao_id; end if;
      select vertical.id into vertical_id from public.verticais_negocio vertical where lower(vertical.vertical) = 'importação' order by vertical.criado_em, vertical.id limit 1;
      if vertical_id is null then insert into public.verticais_negocio (vertical) values ('Importação') returning id into vertical_id; end if;
      insert into public.territorios_comerciais (codigo, nome, regiao_comercial_id, vertical_negocio_id, criado_por, atualizado_por)
      values (codigo_territorio, 'Território importado — ' || codigo_territorio, regiao_id, vertical_id, auth.uid(), auth.uid())
      on conflict (codigo) do update set codigo = excluded.codigo
      returning id into territorio_id;
    end if;

    select vinculo.consultor_id into consultor_id from public.vinculos_comerciais_escolas vinculo
    join public.perfis_usuarios perfil on perfil.id = vinculo.consultor_id and perfil.ativo and perfil.situacao_comercial = 'active'
    where vinculo.escola_id = escola.id and vinculo.inicio_vigencia <= now() and (vinculo.fim_vigencia is null or vinculo.fim_vigencia > now())
    order by vinculo.inicio_vigencia desc, vinculo.id desc limit 1;
    consultor_id := coalesce(consultor_id, administrador_id);

    insert into public.oportunidades (
      numero, escola_id, funil_comercial_id, etapa_funil_id, consultor_responsavel_id, territorio_comercial_id,
      tipo_oportunidade, titulo, valor, probabilidade, criado_por, atualizado_por, chave_origem_importacao, lote_importacao_id
    ) values (
      'IMP-' || upper(substr(md5(chave), 1, 20)), escola.id, funil.id, etapa.id, consultor_id, territorio_id,
      'new_sale', 'Oportunidade importada — ' || escola.nome_escola, 0,
      case etapa.codigo when 'proposta' then .10 when 'negociacao' then .25 when 'contrato' then .45 when 'ganho' then .65 when 'perdido' then .80 when 'aguardando_assinatura' then .90 when 'contrato_assinado' then 1.00 else 0 end,
      auth.uid(), auth.uid(), chave, lote_id
    ) on conflict (chave_origem_importacao) do nothing returning id into oportunidade_id;
    if oportunidade_id is not null then
      insert into public.historico_etapas_oportunidades (oportunidade_id, etapa_destino_id, motivo, metadados, alterado_por)
      values (oportunidade_id, etapa.id, 'Carga inicial via XLSX', jsonb_build_object('origem', 'Oportunidades.xlsx', 'linha', item ->> 'linha', 'territorio', codigo_territorio), auth.uid());
      importadas := importadas + 1;
    end if;
  end loop;
  update public.lotes_importacao_oportunidades set total_importadas = importadas where id = lote_id;
  return validacao || jsonb_build_object('sucesso', true, 'importadas', importadas, 'lote_importacao_id', lote_id);
end;
$$;

revoke all on public.lotes_importacao_oportunidades from anon, authenticated;
grant execute on function public.validar_importacao_oportunidades(jsonb) to authenticated;
grant execute on function public.importar_oportunidades(jsonb, text) to authenticated;

notify pgrst, 'reload schema';
commit;
