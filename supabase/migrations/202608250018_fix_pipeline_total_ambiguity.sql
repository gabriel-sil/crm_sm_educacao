begin;

-- Corrige o conflito entre a coluna interna calculada e o parâmetro de saída
-- total_registros da função PL/pgSQL. O contrato público permanece inalterado.
create or replace function public.listar_oportunidades_pipeline(
  p_funil text,
  p_etapa text default null,
  p_busca text default null,
  p_consultor_id uuid default null,
  p_territorio_id uuid default null,
  p_limite integer default 10,
  p_cursor_criado_em timestamptz default null,
  p_cursor_id uuid default null
)
returns table(oportunidade jsonb, total_registros bigint)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  limite integer := greatest(1, least(coalesce(p_limite, 10), 101));
  busca text := nullif(btrim(p_busca), '');
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para consultar oportunidades';
  end if;
  if p_funil not in ('prospecting', 'base') then
    raise exception using errcode = '22023', message = 'Funil inválido';
  end if;

  return query
  with filtradas as (
    select
      o.id, o.numero, o.titulo, o.valor, o.probabilidade, o.criado_em, o.atualizado_em,
      o.proxima_reuniao_em, o.previsao_fechamento_em, o.fechado_em, o.tipo_oportunidade,
      funil.codigo as codigo_funil, etapa.codigo as codigo_etapa,
      escola.id as escola_id, escola.nome_escola, escola.site,
      consultor.id as consultor_id, consultor.nome_completo as nome_consultor,
      o.territorio_comercial_id, territorio.codigo as codigo_territorio,
      rede.id as rede_ensino_id, rede.nome as nome_rede,
      count(*) over() as total_encontrado
    from public.oportunidades o
    join public.funis_comerciais funil on funil.id = o.funil_comercial_id
    join public.etapas_funis etapa on etapa.id = o.etapa_funil_id
    join public.escolas escola on escola.id = o.escola_id
    left join public.perfis_usuarios consultor on consultor.id = o.consultor_responsavel_id
    join public.territorios_comerciais territorio on territorio.id = o.territorio_comercial_id
    left join public.redes_ensino rede on rede.id = escola.rede_ensino_id
    where o.arquivado_em is null
      and funil.codigo = p_funil
      and (p_etapa is null or etapa.codigo = p_etapa)
      and (p_consultor_id is null or o.consultor_responsavel_id = p_consultor_id)
      and (p_territorio_id is null or o.territorio_comercial_id = p_territorio_id)
      and (busca is null or escola.nome_escola ilike '%' || busca || '%' or o.numero ilike '%' || busca || '%' or o.titulo ilike '%' || busca || '%')
      and public.pode_acessar_oportunidade(o.id)
  ), paginadas as (
    select filtrada.*
    from filtradas filtrada
    where p_cursor_criado_em is null
      or filtrada.criado_em < p_cursor_criado_em
      or (filtrada.criado_em = p_cursor_criado_em and filtrada.id < p_cursor_id)
    order by filtrada.criado_em desc, filtrada.id desc
    limit limite
  )
  select jsonb_build_object(
    'id', pagina.id, 'numero', pagina.numero, 'titulo', pagina.titulo, 'valor', pagina.valor,
    'probabilidade', pagina.probabilidade, 'criado_em', pagina.criado_em,
    'atualizado_em', pagina.atualizado_em, 'proxima_reuniao_em', pagina.proxima_reuniao_em,
    'previsao_fechamento_em', pagina.previsao_fechamento_em, 'fechado_em', pagina.fechado_em,
    'tipo_oportunidade', pagina.tipo_oportunidade, 'codigo_funil', pagina.codigo_funil,
    'codigo_etapa', pagina.codigo_etapa, 'escola_id', pagina.escola_id,
    'nome_escola', pagina.nome_escola, 'site', pagina.site, 'consultor_id', pagina.consultor_id,
    'nome_consultor', pagina.nome_consultor, 'territorio_comercial_id', pagina.territorio_comercial_id,
    'codigo_territorio', pagina.codigo_territorio, 'rede_ensino_id', pagina.rede_ensino_id,
    'nome_rede', pagina.nome_rede, 'contexto', '{}'::jsonb, 'respostas_mover', '[]'::jsonb,
    'produtos_core', '[]'::jsonb
  ), pagina.total_encontrado
  from paginadas pagina;
end;
$$;

grant execute on function public.listar_oportunidades_pipeline(text, text, text, uuid, uuid, integer, timestamptz, uuid) to authenticated;

notify pgrst, 'reload schema';

commit;
