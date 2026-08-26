begin;

create extension if not exists pgtap with schema extensions;
select plan(15);

select has_function('public', 'listar_usuarios_gestao', 'API de listagem de usuários existe');
select has_function('public', 'salvar_perfil_usuario_gestao_interno', 'API interna de perfil existe');
select has_function('public', 'listar_papeis_acesso_gestao', 'API de papéis existe');
select has_function('public', 'salvar_papel_acesso_gestao', 'API de gravação de papel existe');
select has_function('public', 'listar_verticais_negocio_gestao', 'API de verticais existe');
select has_function('public', 'salvar_vertical_negocio_gestao', 'API de gravação de vertical existe');
select has_function('public', 'listar_regioes_comerciais_gestao', 'API de regiões existe');
select has_function('public', 'salvar_regiao_comercial_gestao', 'API de gravação de região existe');

create temporary table total_perfis_gestao as select count(*)::integer as total from public.perfis_usuarios;

set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';

select is(
  (select count(*)::integer from public.listar_usuarios_gestao(null, 1000, 0)),
  (select total from total_perfis_gestao),
  'qualquer perfil ativo consulta todos os usuários pela central'
);
select lives_ok(
  $$select public.salvar_papel_acesso_gestao('{"codigo":"pgtap_role","nome":"Papel pgTAP","nivel_hierarquia":60,"descricao":"Teste"}'::jsonb)$$,
  'perfil ativo cria papel de acesso'
);
select lives_ok(
  $$select public.salvar_vertical_negocio_gestao('{"vertical":"Vertical pgTAP"}'::jsonb)$$,
  'perfil ativo cria uma vertical sem lista fixa'
);
select lives_ok(
  $$select public.salvar_regiao_comercial_gestao('{"nome":"Região pgTAP"}'::jsonb)$$,
  'perfil ativo cria região comercial'
);

set local role service_role;
select lives_ok(
  $$select public.salvar_perfil_usuario_gestao_interno(
    jsonb_build_object(
      'id', '10000000-0000-4000-8000-000000000002',
      'nome_completo', nome_completo,
      'email_corporativo', email_corporativo,
      'codigo_papel_acesso', codigo_papel_acesso,
      'matricula_funcional', matricula_funcional,
      'cargo', cargo,
      'gerente_id', gerente_id,
      'diretor_id', diretor_id,
      'territorio_comercial_id', territorio_comercial_id,
      'situacao_comercial', situacao_comercial
    ),
    '10000000-0000-4000-8000-000000000001'
  ) from public.perfis_usuarios where id = '10000000-0000-4000-8000-000000000002'$$,
  'função interna salva perfil fora da carteira do executor'
);
select is(
  (select diretor_id from public.perfis_usuarios where id = '10000000-0000-4000-8000-000000000002'),
  '10000000-0000-4000-8000-000000000004'::uuid,
  'função interna mantém o diretor informado sem ambiguidade'
);

set local role postgres;
update public.perfis_usuarios set ativo = false, situacao_comercial = 'inactive' where id = '10000000-0000-4000-8000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';
select throws_ok(
  $$select * from public.listar_usuarios_gestao(null, 10, 0)$$,
  '42501',
  'Perfil autenticado e ativo necessário para consultar usuários',
  'perfil inativo não acessa a central'
);

select * from finish();
rollback;
