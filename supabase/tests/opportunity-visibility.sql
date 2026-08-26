begin;

create extension if not exists pgtap with schema extensions;
select plan(16);

select has_function('public', 'pode_acessar_oportunidade', array['uuid'], 'regra única de visibilidade existe');
select col_not_null('public', 'oportunidades', 'territorio_comercial_id', 'toda oportunidade exige território próprio');
select ok(exists (select 1 from public.territorios_comerciais where codigo = 'A_DEFINIR' and situacao = 'active'), 'território temporário ativo existe');
select ok(not exists (select 1 from public.papeis_acesso where codigo = 'national_manager'), 'Gerente Nacional foi removido');

set local role postgres;
create temporary table oportunidades_visibilidade_teste as
with referencias as (
  select
    (select id from public.escolas order by criado_em, id limit 1) as escola_id,
    (select id from public.funis_comerciais where codigo = 'prospecting' limit 1) as funil_id,
    (select etapa.id from public.etapas_funis etapa join public.funis_comerciais funil on funil.id = etapa.funil_comercial_id where funil.codigo = 'prospecting' order by etapa.ordem_exibicao limit 1) as etapa_id,
    (select id from public.territorios_comerciais where codigo = 'CSP1' limit 1) as territorio_id
), inseridas as (
  insert into public.oportunidades (numero, escola_id, funil_comercial_id, etapa_funil_id, consultor_responsavel_id, territorio_comercial_id, tipo_oportunidade, titulo, valor, probabilidade)
  select 'PGTAP-VIS-CONSULTOR', escola_id, funil_id, etapa_id, '10000000-0000-4000-8000-000000000001', territorio_id, 'new_sale', 'Teste visibilidade consultor', 0, 0 from referencias
  union all
  select 'PGTAP-VIS-OUTRO-DONO', escola_id, funil_id, etapa_id, '10000000-0000-4000-8000-000000000005', territorio_id, 'new_sale', 'Teste visibilidade outro dono', 0, 0 from referencias
  returning id, numero
)
select * from inseridas;

set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';
select ok((select public.pode_acessar_oportunidade(id) from oportunidades_visibilidade_teste where numero = 'PGTAP-VIS-CONSULTOR'), 'consultor vê oportunidade própria do seu território');
select ok(not (select public.pode_acessar_oportunidade(id) from oportunidades_visibilidade_teste where numero = 'PGTAP-VIS-OUTRO-DONO'), 'consultor não vê outro responsável no mesmo território');
select is(
  (
    select count(*)
    from public.listar_oportunidades_pipeline(p_funil => 'prospecting', p_limite => 101)
    where oportunidade ->> 'numero' like 'PGTAP-VIS-%'
  ),
  1::bigint,
  'RPC retorna ao consultor somente a oportunidade própria do território'
);
select is(
  (
    select count(*)
    from public.listar_oportunidades_pipeline(
      p_funil => 'prospecting',
      p_busca => 'PGTAP-BUSCA-SEM-RESULTADO',
      p_limite => 10
    )
  ),
  0::bigint,
  'RPC trata ausência de registros como resposta vazia válida'
);

set local role postgres;
update public.perfis_usuarios
set territorio_comercial_id = (select id from public.territorios_comerciais where codigo = 'CSP1')
where id = '10000000-0000-4000-8000-000000000002';
set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000002';
select ok((select bool_and(public.pode_acessar_oportunidade(id)) from oportunidades_visibilidade_teste), 'gerente regional vê todos os donos do seu território');
select is(
  (
    select count(*)
    from public.listar_oportunidades_pipeline(p_funil => 'prospecting', p_limite => 101)
    where oportunidade ->> 'numero' like 'PGTAP-VIS-%'
  ),
  2::bigint,
  'RPC retorna ao gerente regional todos os donos do território'
);

set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000004';
select ok((select bool_and(public.pode_acessar_oportunidade(id)) from oportunidades_visibilidade_teste), 'Diretoria vê todos os territórios e donos');
select lives_ok(
  $$select * from public.listar_oportunidades_pipeline(p_funil => 'base', p_limite => 50)$$,
  'RPC da Diretoria consulta o funil Base sem conflito de total'
);

set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000005","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000005';
select ok((select bool_and(public.pode_acessar_oportunidade(id)) from oportunidades_visibilidade_teste), 'Administrador vê todos os territórios e donos');
select lives_ok(
  $$
    select *
    from public.listar_oportunidades_pipeline(
      p_funil => 'prospecting',
      p_consultor_id => '10000000-0000-4000-8000-000000000001'::uuid,
      p_territorio_id => (select id from public.territorios_comerciais where codigo = 'CSP1' limit 1),
      p_limite => 1
    )
  $$,
  'RPC do Administrador aceita filtros e limite paginado'
);

set local role postgres;
update public.perfis_usuarios set ativo = false, situacao_comercial = 'inactive' where id = '10000000-0000-4000-8000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';
select ok(not (select public.pode_acessar_oportunidade(id) from oportunidades_visibilidade_teste where numero = 'PGTAP-VIS-CONSULTOR'), 'perfil inativo não vê oportunidades');

set local role postgres;
select throws_ok(
  $$update public.perfis_usuarios set territorio_comercial_id = null where id = '10000000-0000-4000-8000-000000000002'$$,
  '23514',
  'Consultor e Gerente Regional precisam ter um território comercial',
  'Gerente Regional não pode ficar sem território'
);

select * from finish();
rollback;
