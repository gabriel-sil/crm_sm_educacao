begin;

-- Corrige a colisão entre a variável local e as colunas situacao consultadas
-- nas tabelas de redes e segmentos, preservando o restante da função já aplicada.
do $$
declare
  definicao text;
  definicao_corrigida text;
begin
  select pg_get_functiondef('public.importar_escolas_cadastro_mestre(jsonb)'::regprocedure)
  into definicao;

  definicao_corrigida := replace(definicao, 'situacao text;', 'v_situacao text;');
  definicao_corrigida := regexp_replace(definicao_corrigida, 'situacao[[:space:]]*:=[[:space:]]*coalesce\(private\.situacao_importacao_escolas', 'v_situacao := coalesce(private.situacao_importacao_escolas');
  definicao_corrigida := regexp_replace(definicao_corrigida, '\),[[:space:]]*situacao,[[:space:]]*rede_id,[[:space:]]*total_alunos,', '), v_situacao, rede_id, total_alunos,');

  if definicao_corrigida = definicao
    or definicao_corrigida ~ '\msituacao\M[[:space:]]+text;'
    or definicao_corrigida ~ '\msituacao\M[[:space:]]*:=[[:space:]]*coalesce\(private\.situacao_importacao_escolas'
    or definicao_corrigida ~ '\),[[:space:]]*\msituacao\M,[[:space:]]*rede_id,[[:space:]]*total_alunos,' then
    raise exception 'Não foi possível corrigir a variável ambígua da importação de escolas';
  end if;

  execute definicao_corrigida;
end;
$$;

create or replace function public.reconciliar_importacao_escolas_cadastro_mestre()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  retorno jsonb;
begin
  if auth.uid() is null or not public.perfil_usuario_ativo() then
    raise exception using errcode = '42501', message = 'Perfil autenticado e ativo necessário para reconciliar a importação';
  end if;

  with importadas as (
    select escola.id, escola.codigo_sic
    from public.escolas escola
    where escola.chave_origem_importacao is not null
  ), sic_repetido as (
    select upper(btrim(codigo_sic)) as codigo, count(*)::integer as quantidade
    from importadas
    where nullif(btrim(codigo_sic), '') is not null
    group by upper(btrim(codigo_sic))
    having count(*) > 1
  )
  select jsonb_build_object(
    'escolas_total', (select count(*) from public.escolas),
    'redes_total', (select count(*) from public.redes_ensino),
    'oportunidades_total', (select count(*) from public.oportunidades),
    'escolas_importadas', (select count(*) from importadas),
    'perfis_importados', (select count(*) from public.perfis_comerciais_escolas perfil join importadas on importadas.id = perfil.escola_id),
    'perfis_pendentes', (select count(*) from public.perfis_comerciais_escolas perfil join importadas on importadas.id = perfil.escola_id where perfil.validacao_pendente),
    'enderecos_importados', (select count(*) from public.enderecos_escolas endereco join importadas on importadas.id = endereco.escola_id),
    'contatos_importados', (select count(*) from public.contatos contato join importadas on importadas.id = contato.escola_id),
    'matriculas_importadas', (select count(*) from public.historico_matriculas_escolas matricula join importadas on importadas.id = matricula.escola_id),
    'vinculos_importados', (select count(*) from public.vinculos_comerciais_escolas vinculo join importadas on importadas.id = vinculo.escola_id),
    'oportunidades_importadas', (select count(*) from public.oportunidades oportunidade join importadas on importadas.id = oportunidade.escola_id),
    'sic_valores_repetidos', (select count(*) from sic_repetido),
    'sic_registros_repetidos', (select coalesce(sum(quantidade), 0) from sic_repetido)
  ) into retorno;

  return retorno;
end;
$$;

revoke all on function public.reconciliar_importacao_escolas_cadastro_mestre() from public;
grant execute on function public.reconciliar_importacao_escolas_cadastro_mestre() to authenticated;

notify pgrst, 'reload schema';

commit;
