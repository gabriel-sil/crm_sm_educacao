begin;

create extension if not exists pgtap with schema extensions;
select plan(12);

select has_table('public', 'lotes_importacao_oportunidades', 'lotes de oportunidades são auditáveis');
select has_column('public', 'oportunidades', 'territorio_comercial_id', 'oportunidade possui território direto');
select has_column('public', 'oportunidades', 'chave_origem_importacao', 'oportunidade possui chave de origem');
select has_function('public', 'validar_importacao_oportunidades', array['jsonb']);
select has_function('public', 'importar_oportunidades', array['jsonb', 'text']);

set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000005","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000005';

create temporary table dados_importacao_oportunidades_teste (payload jsonb);
insert into dados_importacao_oportunidades_teste values (jsonb_build_array(
  jsonb_build_object('linha', 2, 'sic', 'SIC-4101', 'tipo_carteira', 'prospecting', 'fase_pipeline', 'proposta', 'codigo_territorio', 'PGTAP-IMP', 'chave_origem_importacao', 'pgtap-oportunidade-v1'),
  jsonb_build_object('linha', 3, 'sic', 'SIC-INEXISTENTE', 'tipo_carteira', 'base', 'fase_pipeline', 'contrato_assinado', 'codigo_territorio', 'PGTAP-IMP', 'chave_origem_importacao', 'pgtap-oportunidade-inexistente'),
  jsonb_build_object('linha', 4, 'sic', 'SIC-4101', 'tipo_carteira', 'base', 'fase_pipeline', 'proposta', 'codigo_territorio', '', 'chave_origem_importacao', 'pgtap-oportunidade-sem-territorio')
));

select is((select public.validar_importacao_oportunidades(payload) #>> '{linhas,0,status}' from dados_importacao_oportunidades_teste), 'Nova', 'SIC ativo e território novo são importáveis');
select is((select public.validar_importacao_oportunidades(payload) #>> '{linhas,1,status}' from dados_importacao_oportunidades_teste), 'Ignorada', 'SIC inexistente é ignorado');
select is((select public.validar_importacao_oportunidades(payload) #>> '{linhas,2,status}' from dados_importacao_oportunidades_teste), 'Ignorada', 'código de território vazio é ignorado');
select is((select public.importar_oportunidades(payload, 'pgtap.xlsx') ->> 'importadas' from dados_importacao_oportunidades_teste), '1', 'a importação grava somente a linha válida');
select ok((select territorio_comercial_id is not null from public.oportunidades where chave_origem_importacao = 'pgtap-oportunidade-v1'), 'o território novo fica gravado diretamente na oportunidade');
select is((select public.validar_importacao_oportunidades(payload) #>> '{linhas,0,status}' from dados_importacao_oportunidades_teste), 'Ignorada', 'a mesma assinatura é idempotente');
select is((select count(*)::integer from public.oportunidades where chave_origem_importacao = 'pgtap-oportunidade-v1'), 1, 'reenvio não duplica a oportunidade');

select * from finish();
rollback;
