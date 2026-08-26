begin;

create extension if not exists pgtap with schema extensions;
select plan(15);

select has_column('public', 'perfis_comerciais_escolas', 'estrategia', 'estratégia permanece no perfil comercial da escola');
select hasnt_column('public', 'escolas', 'estrategia', 'escolas não duplicam a estratégia comercial');
select is(
  (select count(*)::integer from pg_constraint
   where conname = 'verifica_estrategia_perfil_comercial_escola'
     and conrelid = 'public.perfis_comerciais_escolas'::regclass),
  1,
  'catálogo de estratégias possui restrição no banco'
);
select is(
  (select count(*)::integer from public.perfis_comerciais_escolas
   where estrategia is not null
     and estrategia not in ('Conquistar', 'Expandir e Fidelizar', 'Antecipar Renovação', 'Renovar de Imediato')),
  0,
  'migração não deixa estratégias legadas fora do catálogo'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';

create temporary table estrategia_escola_base (payload jsonb);
insert into estrategia_escola_base
select jsonb_build_object(
  'linha', 2, 'versao_template', '1',
  'chave_origem_importacao', 'pgtap-estrategia-base:2',
  'nome_escola', 'Escola Estratégia', 'razao_social', 'Escola Estratégia Ltda.', 'nome_fantasia', 'Escola Estratégia',
  'cnpj', '', 'codigo_sic', 'CSV-ESTRATEGIA-BASE', 'codigo_mec', '',
  'segmento_educacional', 'Educação Básica', 'situacao_cadastro', 'Cliente Ativo',
  'pertence_rede', 'Não', 'codigo_rede', '', 'segmento_comercial', 'Premium', 'nec', 'Não',
  'estrategia', '', 'uf', 'SP', 'municipio', 'São Paulo', 'logradouro', 'Rua da Estratégia',
  'ano_letivo', '2026', 'codigo_territorio', (select codigo from public.territorios_comerciais order by codigo limit 1),
  'matricula_consultor', (select matricula_funcional from public.perfis_usuarios where id = auth.uid()),
  'nome_contato', 'Contato Estratégia'
);

create temporary table estrategias_canonicas (payload jsonb);
insert into estrategias_canonicas
select jsonb_agg(
  base.payload || jsonb_build_object(
    'linha', catalogo.ordem + 1,
    'chave_origem_importacao', 'pgtap-estrategia-canonica:' || (catalogo.ordem + 1),
    'codigo_sic', 'CSV-ESTRATEGIA-' || catalogo.ordem,
    'estrategia', catalogo.valor
  ) order by catalogo.ordem
)
from estrategia_escola_base base
cross join (values
  (1, 'Conquistar'),
  (2, 'Expandir e Fidelizar'),
  (3, 'Antecipar Renovação'),
  (4, 'Renovar de Imediato')
) as catalogo(ordem, valor);

select is(
  (select public.validar_importacao_escolas_cadastro_mestre(payload) ->> 'invalidas' from estrategias_canonicas),
  '0',
  'os quatro valores oficiais são aceitos'
);
select is(
  (select public.importar_escolas_cadastro_mestre(payload) ->> 'sucesso' from estrategias_canonicas),
  'true',
  'os quatro valores oficiais são importados'
);
select is(
  (select string_agg(perfil.estrategia, '|' order by perfil.estrategia)
   from public.perfis_comerciais_escolas perfil
   join public.escolas escola on escola.id = perfil.escola_id
   where escola.codigo_sic like 'CSV-ESTRATEGIA-%' and escola.codigo_sic <> 'CSV-ESTRATEGIA-BASE'),
  'Antecipar Renovação|Conquistar|Expandir e Fidelizar|Renovar de Imediato',
  'a importação persiste os valores canônicos no perfil comercial'
);

select is(
  (select public.validar_importacao_escolas_cadastro_mestre(jsonb_build_array(
    payload || jsonb_build_object('linha', 10, 'chave_origem_importacao', 'pgtap-estrategia-vazia:10', 'codigo_sic', 'CSV-ESTRATEGIA-VAZIA', 'estrategia', '')
  )) #>> '{linhas,0,status}' from estrategia_escola_base),
  'Nova',
  'estratégia vazia continua opcional'
);
select is(
  (select public.importar_escolas_cadastro_mestre(jsonb_build_array(
    payload || jsonb_build_object('linha', 10, 'chave_origem_importacao', 'pgtap-estrategia-vazia:10', 'codigo_sic', 'CSV-ESTRATEGIA-VAZIA', 'estrategia', '')
  )) ->> 'sucesso' from estrategia_escola_base),
  'true',
  'escola sem estratégia é importada'
);
select ok(
  (select perfil.estrategia is null
   from public.perfis_comerciais_escolas perfil
   join public.escolas escola on escola.id = perfil.escola_id
   where escola.codigo_sic = 'CSV-ESTRATEGIA-VAZIA'),
  'campo vazio é persistido como nulo'
);

select is(
  (select public.validar_importacao_escolas_cadastro_mestre(jsonb_build_array(
    payload || jsonb_build_object('linha', 11, 'chave_origem_importacao', 'pgtap-estrategia-antiga:11', 'codigo_sic', 'CSV-ESTRATEGIA-ANTIGA', 'estrategia', 'Antecipar Renovar')
  )) #>> '{linhas,0,status}' from estrategia_escola_base),
  'Nova',
  'valor antigo Antecipar Renovar é aceito como rascunho'
);
select is(
  (select public.validar_importacao_escolas_cadastro_mestre(jsonb_build_array(
    payload || jsonb_build_object('linha', 11, 'chave_origem_importacao', 'pgtap-estrategia-antiga:11', 'codigo_sic', 'CSV-ESTRATEGIA-ANTIGA', 'estrategia', 'Antecipar Renovar')
  )) #>> '{linhas,0,avisos,0,campo}' from estrategia_escola_base),
  'estrategia',
  'aviso identifica a coluna estratégia sanitizada'
);
select is(
  (select public.validar_importacao_escolas_cadastro_mestre(jsonb_build_array(
    payload || jsonb_build_object('linha', 12, 'chave_origem_importacao', 'pgtap-estrategia-invalida:12', 'codigo_sic', 'CSV-ESTRATEGIA-INVALIDA', 'estrategia', 'Conservar')
  )) #>> '{linhas,0,pendente}' from estrategia_escola_base),
  'true',
  'valor fora do catálogo força validação pendente'
);

select is(
  (select public.importar_escolas_cadastro_mestre(jsonb_build_array(
    payload || jsonb_build_object('linha', 13, 'chave_origem_importacao', 'pgtap-estrategia-atomica:13', 'codigo_sic', 'CSV-ESTRATEGIA-ATOMICA-OK', 'estrategia', 'Conquistar'),
    payload || jsonb_build_object('linha', 14, 'chave_origem_importacao', 'pgtap-estrategia-atomica:14', 'versao_template', '2', 'codigo_sic', 'CSV-ESTRATEGIA-ATOMICA-BAD', 'estrategia', 'Antecipar Renovar')
  )) ->> 'sucesso' from estrategia_escola_base),
  'false',
  'erro estrutural impede a carga completa'
);
select is(
  (select count(*)::integer from public.escolas
   where codigo_sic in ('CSV-ESTRATEGIA-ATOMICA-OK', 'CSV-ESTRATEGIA-ATOMICA-BAD')),
  0,
  'carga inválida não grava parcialmente a escola válida'
);

select * from finish();
rollback;
