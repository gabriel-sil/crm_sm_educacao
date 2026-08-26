begin;

create extension if not exists pgtap with schema extensions;
select plan(10);

select has_function('public', 'validar_importacao_redes_cadastro_mestre', array['jsonb']);
select has_function('public', 'importar_redes_cadastro_mestre', array['jsonb']);

set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';

create temporary table dados_importacao_redes_teste (payload jsonb, escolas integer, oportunidades integer);
insert into dados_importacao_redes_teste
select jsonb_build_array(jsonb_build_object(
  'linha', 2, 'versao_template', '1', 'codigo_rede', 'CSV-REDE-PGTAP',
  'nome_rede', 'Rede CSV pgTAP', 'tipo_rede', 'Privada', 'congregacao', 'Laica',
  'codigo_municipio', '3550308', 'complemento', 'Sede', 'microrregiao', 'São Paulo',
  'mesorregiao', 'Metropolitana', 'descricao', 'Importação de teste', 'observacoes', 'Observação de teste'
)), (select count(*)::integer from public.escolas), (select count(*)::integer from public.oportunidades);

select is((select public.validar_importacao_redes_cadastro_mestre(payload) #>> '{linhas,0,status}' from dados_importacao_redes_teste), 'Nova', 'rede CSV válida é reconhecida como nova');
select is((select public.importar_redes_cadastro_mestre(payload) ->> 'sucesso' from dados_importacao_redes_teste), 'true', 'importação de redes grava carga válida atomicamente');
select is(
  (select concat_ws('|', codigo, nome, tipo_rede, situacao, codigo_municipio, observacoes) from public.redes_ensino where codigo = 'CSV-REDE-PGTAP'),
  'CSV-REDE-PGTAP|Rede CSV pgTAP|Privada|active|3550308|Observação de teste',
  'importação grava somente os campos da rede com situação ativa'
);
select is((select public.validar_importacao_redes_cadastro_mestre(payload) #>> '{linhas,0,status}' from dados_importacao_redes_teste), 'Ignorada', 'rede existente é ignorada sem atualização');
select is((select count(*)::integer from public.redes_ensino where codigo = 'CSV-REDE-PGTAP'), 1, 'código existente não duplica a rede');
select is(
  (select public.importar_redes_cadastro_mestre(jsonb_build_array(
    payload -> 0,
    (payload -> 0) || jsonb_build_object('linha', 3, 'codigo_rede', 'CSV-REDE-INVALIDA', 'nome_rede', '', 'tipo_rede', 'Privada')
  )) ->> 'sucesso' from dados_importacao_redes_teste),
  'false', 'linha inválida impede toda a carga'
);
select is((select count(*)::integer from public.redes_ensino where codigo = 'CSV-REDE-INVALIDA'), 0, 'carga inválida não grava redes parciais');
select is(
  (select concat_ws('|', ((select count(*) from public.escolas) - escolas)::text, ((select count(*) from public.oportunidades) - oportunidades)::text) from dados_importacao_redes_teste),
  '0|0', 'importação de redes não altera escolas ou oportunidades'
);
select is(
  (select public.validar_importacao_redes_cadastro_mestre(jsonb_build_array(jsonb_build_object('linha', 2, 'versao_template', '1', 'codigo_rede', 'IND-CSV', 'nome_rede', 'Independente', 'tipo_rede', 'Independente'))) #>> '{linhas,0,status}'),
  'Inválida', 'rede técnica Independente é bloqueada'
);

select * from finish();
rollback;
