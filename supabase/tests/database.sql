begin;

create extension if not exists pgtap with schema extensions;
select plan(134);

select has_table('public', 'perfis_usuarios', 'profiles existe');
select has_table('public', 'escolas', 'schools existe');
select hasnt_table('public', 'mantenedoras', 'mantenedoras foram removidas');
select hasnt_table('public', 'vinculos_organizacionais_escolas', 'vínculos organizacionais foram consolidados nas escolas');
select has_column('public', 'escolas', 'rede_ensino_id', 'escolas contêm a rede de ensino atual');
select has_column('public', 'escolas', 'quantidade_alunos', 'escolas armazenam o total calculado de alunos');
select is(
  (select is_nullable from information_schema.columns
   where table_schema = 'public' and table_name = 'escolas' and column_name = 'quantidade_alunos'),
  'NO',
  'o total de alunos sempre possui um valor'
);
select has_column('public', 'redes_ensino', 'codigo_municipio', 'a rede contém o código compartilhado do município');
select has_column('public', 'redes_ensino', 'complemento', 'a rede contém o complemento compartilhado');
select has_column('public', 'redes_ensino', 'microrregiao', 'a rede contém a microrregião compartilhada');
select has_column('public', 'redes_ensino', 'mesorregiao', 'a rede contém a mesorregião compartilhada');
select hasnt_column('public', 'enderecos_escolas', 'codigo_municipio', 'o endereço não duplica o código do município da rede');
select hasnt_column('public', 'enderecos_escolas', 'complemento', 'o endereço não duplica o complemento da rede');
select hasnt_column('public', 'enderecos_escolas', 'microrregiao', 'o endereço não duplica a microrregião da rede');
select hasnt_column('public', 'enderecos_escolas', 'mesorregiao', 'o endereço não duplica a mesorregião da rede');
select is(
  (select is_nullable from information_schema.columns
   where table_schema = 'public' and table_name = 'escolas' and column_name = 'rede_ensino_id'),
  'NO',
  'a rede de ensino é obrigatória para escolas'
);
select is(
  (select count(*)::integer from pg_constraint
   where conrelid = 'public.escolas'::regclass
     and confrelid = 'public.redes_ensino'::regclass and contype = 'f'),
  1,
  'escolas referenciam diretamente redes_ensino'
);
select is(
  (select count(*)::integer from public.escolas escola
   join public.redes_ensino rede on rede.id = escola.rede_ensino_id),
  10,
  'as dez escolas preservam uma rede válida'
);
select hasnt_table('public', 'vinculos_escolas_contatos', 'vínculos de contatos foram consolidados');
select has_column('public', 'contatos', 'escola_id', 'contatos contêm a escola atual');
select has_column('public', 'contatos', 'papel_relacionamento', 'contatos contêm o papel no relacionamento');
select has_column('public', 'contatos', 'principal', 'contatos identificam o principal da escola');
select has_column('public', 'contatos', 'inicio_vigencia', 'contatos preservam o início da vigência');
select has_column('public', 'contatos', 'fim_vigencia', 'contatos preservam o fim da vigência');
select is(
  (select is_nullable from information_schema.columns
   where table_schema = 'public' and table_name = 'contatos' and column_name = 'escola_id'),
  'NO',
  'todo contato pertence obrigatoriamente a uma escola'
);
select is(
  (select count(*)::integer from pg_constraint
   where conrelid = 'public.contatos'::regclass
     and confrelid = 'public.escolas'::regclass and contype = 'f'),
  1,
  'contatos referenciam diretamente escolas'
);
select is((select count(*)::integer from public.contatos), 10, 'os dez contatos foram preservados');
select is(
  (select count(*)::integer from public.contatos contato
   join public.escolas escola on escola.id = contato.escola_id),
  10,
  'os dez contatos possuem uma escola válida'
);
select is(
  (select count(*)::integer
   from (select escola_id from public.contatos
         where principal and fim_vigencia is null and arquivado_em is null
         group by escola_id having count(*) > 1) duplicados),
  0,
  'cada escola possui no máximo um contato principal ativo'
);
select is(
  (select count(*)::integer from auditoria.alteracoes_registros
   where nome_tabela in ('school_contacts', 'vinculos_escolas_contatos')),
  0,
  'os metadados técnicos dos vínculos antigos foram descartados'
);
select is(
  (select count(*)::integer from public.v_visao_360_escolas
   where jsonb_array_length(contatos) = 1),
  10,
  'a visão 360 preserva um contato principal por escola'
);
select is(
  (select count(*)::integer from information_schema.columns
   where table_schema = 'public'
     and table_name in ('v_cartoes_funil', 'v_detalhes_oportunidades', 'v_visao_360_escolas')
     and column_name like '%mantenedor%'),
  0,
  'as views públicas não expõem campos de mantenedora'
);
select is(
  (select count(*)::integer from pg_proc procedimento
   join pg_namespace esquema on esquema.oid = procedimento.pronamespace
   where esquema.nspname = 'private' and procedimento.proname = 'validar_vinculo_organizacional_escola'),
  0,
  'a função de validação do vínculo antigo foi removida'
);
select is(
  (select count(*)::integer from auditoria.alteracoes_registros
   where nome_tabela in ('maintainers', 'mantenedoras', 'school_organization_assignments', 'vinculos_organizacionais_escolas')
      or coalesce(valores_anteriores::text, '') ilike '%mantenedor%'
      or coalesce(valores_novos::text, '') ilike '%mantenedor%'),
  0,
  'a auditoria antiga de mantenedoras foi apagada'
);
select is(
  (select count(*)::integer from public.perguntas_mover where texto_pergunta ilike '%mantenedor%'),
  0,
  'as perguntas comerciais não mencionam mantenedoras'
);
select has_table('public', 'vinculos_comerciais_escolas', 'vínculo comercial temporal existe');
select hasnt_column('public', 'territorios_comerciais', 'situacao', 'territórios não possuem situação');
select hasnt_column('public', 'territorios_comerciais', 'arquivado_em', 'territórios não possuem arquivamento');
select has_table('public', 'oportunidades', 'opportunities existe');
select has_table('public', 'respostas_mover', 'MOVER existe');
select has_table('public', 'versoes_matriz_core', 'Matriz de Core versionada existe');
select has_table('public', 'revisoes_simulacoes', 'revisões do simulador existem');
select has_table('public', 'historico_aprovacoes', 'eventos de aprovação existem');
select has_table('auditoria', 'alteracoes_registros', 'auditoria técnica existe');
select has_table('integracao', 'eventos_recebidos', 'inbox de integração existe');
select has_table('integracao', 'eventos_a_publicar', 'outbox transacional existe');
select hasnt_table('public', 'vinculos_perfis_papeis', 'vínculos de papéis foram consolidados');
select hasnt_table('public', 'consultores', 'consultores foram consolidados');
select hasnt_table('public', 'vinculos_consultores_territorios', 'vínculos de territórios foram consolidados');
select has_column('public', 'perfis_usuarios', 'codigo_papel_acesso', 'perfil contém o papel atual');
select has_column('public', 'perfis_usuarios', 'matricula_funcional', 'perfil contém a matrícula funcional');
select has_column('public', 'perfis_usuarios', 'cargo', 'perfil contém o cargo comercial');
select has_column('public', 'perfis_usuarios', 'gerente_id', 'perfil contém a hierarquia de gerente');
select has_column('public', 'perfis_usuarios', 'diretor_id', 'perfil contém a hierarquia de diretoria');
select has_column('public', 'perfis_usuarios', 'territorio_comercial_id', 'perfil contém o território atual');
select has_column('public', 'perfis_usuarios', 'situacao_comercial', 'perfil contém a situação comercial');
select has_column('public', 'perfis_usuarios', 'arquivado_comercial_em', 'perfil contém o arquivamento comercial');
select is(
  (select count(*)::integer from pg_constraint
   where conrelid = 'public.oportunidades'::regclass
     and confrelid = 'public.perfis_usuarios'::regclass and contype = 'f'),
  1,
  'oportunidades referenciam perfis_usuarios'
);
select is(
  (select count(*)::integer from pg_constraint
   where conrelid = 'public.vinculos_comerciais_escolas'::regclass
     and confrelid = 'public.perfis_usuarios'::regclass and contype = 'f'),
  1,
  'vínculos comerciais de escolas referenciam perfis_usuarios'
);

select has_function('public', 'transicionar_oportunidade', array['uuid', 'text', 'jsonb', 'text']);
select has_function('public', 'converter_prospeccao_para_base', array['uuid']);
select has_function('public', 'salvar_revisao_simulacao', array['uuid', 'uuid', 'text', 'jsonb', 'jsonb', 'uuid']);
select has_function('public', 'solicitar_aprovacao', array['uuid', 'text', 'text']);
select has_function('public', 'decidir_aprovacao', array['uuid', 'text', 'text']);
select has_function('public', 'definir_vinculo_comercial_escola', array['uuid', 'uuid', 'uuid', 'text']);
select has_function('public', 'salvar_cadastro_escola', array['jsonb']);
select has_function('public', 'gerar_versao_proposta', array['uuid', 'uuid', 'text', 'date', 'text', 'text', 'text', 'jsonb']);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.escolas'::regclass),
  'RLS está habilitado em schools'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.oportunidades'::regclass),
  'RLS está habilitado em opportunities'
);
select is(
  (select count(*)::integer from pg_policies where schemaname = 'public' and tablename = 'oportunidades' and cmd = 'DELETE'),
  0,
  'o cliente não possui política de exclusão física de oportunidades'
);
select is(
  (select count(*)::integer from public.escolas where cnpj is not null and cnpj !~ '^[0-9]{14}$'),
  0,
  'CNPJs do seed estão normalizados'
);
select throws_ok(
  $$delete from public.oportunidades where numero = 'OPP-EDU-2026-0001'$$,
  '55000',
  'Physical deletion is disabled for commercial table oportunidades',
  'o banco bloqueia exclusão física de dados comerciais'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';
set local "request.jwt.claim.role" = 'authenticated';

select is(
  public.obter_consultor_atual_id(),
  '10000000-0000-4000-8000-000000000001'::uuid,
  'o consultor atual usa o UUID do perfil'
);
select is(
  public.pode_gerenciar_dados_mestres(),
  false,
  'consultor não altera os dados compartilhados da rede'
);

select throws_ok(
  $$insert into public.territorios_comerciais (codigo, nome, regiao_comercial_id, vertical_negocio_id)
    select 'PGTAP-TERRITORIO', 'Território pgTAP', regiao.id, vertical.id
    from public.regioes_comerciais regiao
    cross join public.verticais_negocio vertical
    limit 1$$,
  '42501',
  'new row violates row-level security policy for table "territorios_comerciais"',
  'consultor não pode criar território diretamente'
);

select is(
  (select count(*)::integer from public.listar_territorios_cadastro_mestre(null, 1000, 0)),
  (select count(*)::integer from public.territorios_comerciais),
  'cadastro mestre expõe todos os territórios para o consultor autenticado'
);
select lives_ok(
  $$select public.salvar_cadastro_territorio_cadastro_mestre(jsonb_build_object(
      'codigo', 'PGTAP-TERRITORIO-RPC',
      'nome', 'Território via API',
      'regiao_comercial_id', (select id from public.regioes_comerciais order by id limit 1),
      'vertical_negocio_id', (select id from public.verticais_negocio order by id limit 1)
    ))$$,
  'consultor cria território pela API exclusiva do cadastro mestre'
);
select is(
  (select territorio ->> 'nome' from public.listar_territorios_cadastro_mestre('PGTAP-TERRITORIO-RPC', 10, 0) limit 1),
  'Território via API',
  'API devolve o território criado'
);
select is(
  (select territorio -> 'criado_por' ->> 'id' from public.listar_territorios_cadastro_mestre('PGTAP-TERRITORIO-RPC', 10, 0) limit 1),
  '10000000-0000-4000-8000-000000000001',
  'API registra o autor autenticado'
);
select lives_ok(
  $$select public.salvar_cadastro_territorio_cadastro_mestre(jsonb_build_object(
      'id', (select id from public.territorios_comerciais where codigo = 'PGTAP-TERRITORIO-RPC'),
      'codigo', 'PGTAP-TERRITORIO-RPC',
      'nome', 'Território via API editado',
      'regiao_comercial_id', (select id from public.regioes_comerciais order by id limit 1),
      'vertical_negocio_id', (select id from public.verticais_negocio order by id limit 1)
    ))$$,
  'consultor edita território pela API exclusiva do cadastro mestre'
);
select is(
  (select territorio ->> 'nome' from public.listar_territorios_cadastro_mestre('PGTAP-TERRITORIO-RPC', 10, 0) limit 1),
  'Território via API editado',
  'edição pela API fica persistida'
);
select throws_ok(
  $$select public.salvar_cadastro_territorio_cadastro_mestre(jsonb_build_object(
      'codigo', 'PGTAP-TERRITORIO-RPC',
      'nome', 'Território duplicado',
      'regiao_comercial_id', (select id from public.regioes_comerciais order by id limit 1),
      'vertical_negocio_id', (select id from public.verticais_negocio order by id limit 1)
    ))$$,
  '23505',
  'Já existe um território com este código',
  'API bloqueia código de território duplicado'
);
select throws_ok(
  $$select public.salvar_cadastro_territorio_cadastro_mestre(jsonb_build_object(
      'codigo', 'PGTAP-TERRITORIO-INVALIDO',
      'nome', 'Território inválido',
      'regiao_comercial_id', '00000000-0000-4000-8000-000000000099',
      'vertical_negocio_id', (select id from public.verticais_negocio order by id limit 1)
    ))$$,
  '23503',
  'Região comercial inválida',
  'API valida a referência de região comercial'
);

select is(
  (select count(*)::integer from public.escolas),
  3,
  'consultor enxerga somente sua carteira'
);
select is(
  (select count(*)::integer from public.contatos),
  3,
  'consultor enxerga somente contatos de sua carteira'
);
select is(
  (select count(*)::integer from public.listar_escolas_cadastro_mestre(null, 100, 0)),
  10,
  'cadastro mestre expõe todas as escolas para o consultor autenticado'
);
select has_column('public', 'perfis_comerciais_escolas', 'nec', 'perfil comercial identifica escolas NEC');
select is(
  (select is_nullable from information_schema.columns
   where table_schema = 'public' and table_name = 'perfis_comerciais_escolas' and column_name = 'nec'),
  'NO',
  'identificação NEC é obrigatória no banco'
);
select is(
  (select column_default from information_schema.columns
   where table_schema = 'public' and table_name = 'perfis_comerciais_escolas' and column_name = 'nec'),
  'false',
  'novos perfis comerciais iniciam como não NEC'
);
select is(
  (select count(*)::integer from public.perfis_comerciais_escolas),
  (select count(*)::integer from public.escolas),
  'toda escola possui perfil comercial para armazenar NEC'
);
select is(
  (select count(*)::integer from public.perfis_comerciais_escolas where nec),
  0,
  'todas as escolas atuais foram definidas como não NEC'
);
select is(
  (select (escola ->> 'codigo_escola') from public.listar_escolas_cadastro_mestre('Horizonte', 10, 0) limit 1),
  'ESC-00008',
  'cadastro mestre pesquisa escola fora da carteira por nome'
);
select lives_ok(
  $$with referencia as (
      select escola from public.listar_escolas_cadastro_mestre('Marista', 10, 0) limit 1
    )
    select public.salvar_cadastro_escola_cadastro_mestre(jsonb_build_object(
      'ano_letivo', 2026,
      'escola', jsonb_build_object(
        'codigo_escola', 'ESC-PGTAP-MESTRE',
        'nome_escola', 'Escola PG TAP Mestre',
        'razao_social', 'Escola PG TAP Mestre Ltda.',
        'nome_fantasia', 'Escola PG TAP Mestre',
        'cnpj', '99999999000199',
        'segmento', 'Educação Básica',
        'situacao_cadastro', 'included',
        'rede_ensino_id', escola #>> '{organizacao,network,id}'
      ),
      'perfil_comercial', jsonb_build_object('classificacao', 'popular', 'pontuacao_comercial', 0, 'pontuacao_total', 0, 'nec', true),
      'matriculas', jsonb_build_array(
        jsonb_build_object('codigo_segmento', 'educacao_infantil', 'quantidade_alunos', 10),
        jsonb_build_object('codigo_segmento', 'fundamental_anos_iniciais', 'quantidade_alunos', 20),
        jsonb_build_object('codigo_segmento', 'fundamental_anos_finais', 'quantidade_alunos', 20),
        jsonb_build_object('codigo_segmento', 'ensino_medio', 'quantidade_alunos', 10)
      ),
      'vinculo_comercial', jsonb_build_object(
        'territorio_comercial_id', escola #>> '{vinculo_comercial,territory,id}',
        'consultor_id', escola #>> '{vinculo_comercial,consultant,id}'
      )
    )) from referencia$$,
  'consultor cadastra uma escola fora da carteira pelo cadastro mestre'
);
select is(
  (select count(*)::integer from public.listar_escolas_cadastro_mestre('PG TAP Mestre', 10, 0)),
  1,
  'escola cadastrada aparece imediatamente na consulta do cadastro mestre'
);
select is(
  (select escola #>> '{perfil_comercial,nec}' from public.listar_escolas_cadastro_mestre('PG TAP Mestre', 10, 0) limit 1),
  'true',
  'cadastro mestre persiste e retorna escola NEC'
);
select lives_ok(
  $$select public.inativar_escola_cadastro_mestre((select (escola ->> 'id')::uuid from public.listar_escolas_cadastro_mestre('Marista', 10, 0) limit 1))$$,
  'consultor consegue inativar escola fora da carteira pelo cadastro mestre'
);
select is(
  (select escola ->> 'situacao_cadastro' from public.listar_escolas_cadastro_mestre('Marista', 10, 0) limit 1),
  'inactive_customer',
  'inativação do cadastro mestre persiste sem excluir a escola'
);
select has_function('public', 'validar_importacao_escolas_cadastro_mestre', array['jsonb']);
select has_function('public', 'importar_escolas_cadastro_mestre', array['jsonb']);

create temporary table dados_importacao_escolas_teste (payload jsonb, redes integer, territorios integer, usuarios integer);
insert into dados_importacao_escolas_teste
select jsonb_build_array(jsonb_build_object(
  'linha', 2, 'versao_template', '1',
  'chave_origem_importacao', 'pgtap-escolas-base:2',
  'nome_escola', 'Escola CSV pgTAP', 'razao_social', 'Escola CSV pgTAP Ltda.', 'nome_fantasia', 'Escola CSV',
  'cnpj', '11.222.333/0001-81', 'codigo_sic', 'CSV-PGTAP-001', 'codigo_mec', 'MEC-CSV-001',
  'segmento_educacional', 'Educação Básica', 'porte', 'Médio', 'site', 'csv.test', 'situacao_cadastro', 'Cliente Ativo',
  'pertence_rede', 'Não', 'codigo_rede', '', 'segmento_comercial', 'Premium', 'faixa_alunos', 'Até 500', 'nec', 'Sim',
  'provincia', 'São Paulo', 'confissao', 'Católica', 'classe_matriz', 'A', 'estrategia', 'Conquistar',
  'oportunidade_mapeada', 'Não', 'abertura_ftd', 'Sim', 'plano_acao_ia', 'Visita em setembro',
  'pontuacao_comercial', '72', 'pontuacao_total', '81', 'pontuacao_saude', '90', 'potencial', 'Alto',
  'temperatura_relacionamento', 'Quente - Embaixador', 'sinal_risco', 'Nenhum — escola estável',
  'potencial_crescimento', 'Alto — multiproduto evidente', 'conta_estrategica', 'Sim', 'tipo_carteira', 'Prospecção',
  'receita_liquida_atual', '125000,50', 'ativacao_sm_direto', '2500,00', 'experiencia_ecos', 'Sim',
  'estande_bett', 'Não', 'patrocinado_bett', 'Não', 'validacao_pendente', 'Não',
  'cep', '01310-100', 'uf', 'SP', 'municipio', 'São Paulo', 'logradouro', 'Avenida Paulista', 'numero_logradouro', '1000', 'bairro', 'Bela Vista',
  'ano_letivo', '2026', 'alunos_educacao_infantil', '10', 'alunos_fundamental_anos_iniciais', '20',
  'alunos_fundamental_anos_finais', '20', 'alunos_ensino_medio', '10',
  'codigo_territorio', (select codigo from public.territorios_comerciais order by codigo limit 1),
  'matricula_consultor', (select matricula_funcional from public.perfis_usuarios where id = auth.uid()),
  'nome_contato', 'Maria CSV', 'cargo_contato', 'Diretora', 'papel_relacionamento_contato', 'Decisora',
  'telefone_contato', '11999999999', 'email_contato', 'maria.csv@example.com'
)),
(select count(*)::integer from public.redes_ensino),
(select count(*)::integer from public.territorios_comerciais),
(select count(*)::integer from public.perfis_usuarios);

select is(
  (select public.validar_importacao_escolas_cadastro_mestre(payload) #>> '{linhas,0,status}' from dados_importacao_escolas_teste),
  'Nova',
  'validação reconhece uma escola nova antes de gravar'
);
select is(
  (select public.importar_escolas_cadastro_mestre(payload) ->> 'sucesso' from dados_importacao_escolas_teste),
  'true',
  'importação CSV grava uma carga válida atomicamente'
);
select is(
  (select concat_ws('|', situacao_cadastro, quantidade_alunos::text, rede.nome)
   from public.escolas escola join public.redes_ensino rede on rede.id = escola.rede_ensino_id
   where escola.codigo_sic = 'CSV-PGTAP-001'),
  'active_customer|60|Independente',
  'escola importada possui situação, total calculado e rede técnica correta'
);
select is(
  (select concat_ws('|', classificacao, nec::text, pontuacao_total::text, provincia, tipo_carteira, receita_liquida_atual::text)
   from public.perfis_comerciais_escolas perfil join public.escolas escola on escola.id = perfil.escola_id
   where escola.codigo_sic = 'CSV-PGTAP-001'),
  'premium|true|81|São Paulo|prospecting|125000.50',
  'perfil comercial completo é persistido pela importação'
);
select is(
  (select count(*)::integer from public.enderecos_escolas endereco join public.escolas escola on escola.id = endereco.escola_id where escola.codigo_sic = 'CSV-PGTAP-001'),
  1,
  'importação cria um endereço principal'
);
select is(
  (select concat_ws('|', count(*)::text, sum(matricula.quantidade_alunos)::text)
   from public.historico_matriculas_escolas matricula join public.escolas escola on escola.id = matricula.escola_id where escola.codigo_sic = 'CSV-PGTAP-001'),
  '4|60',
  'importação cria os quatro registros de matrícula'
);
select is(
  (select count(*)::integer from public.contatos contato join public.escolas escola on escola.id = contato.escola_id
   where escola.codigo_sic = 'CSV-PGTAP-001' and contato.principal and contato.email = 'maria.csv@example.com'),
  1,
  'importação cria o contato principal'
);
select is(
  (select count(*)::integer from public.vinculos_comerciais_escolas vinculo join public.escolas escola on escola.id = vinculo.escola_id
   where escola.codigo_sic = 'CSV-PGTAP-001' and vinculo.origem = 'importacao_csv'),
  1,
  'importação cria o vínculo comercial sem criar consultor ou território'
);
select is(
  (select concat_ws('|', resultado ->> 'sucesso', resultado ->> 'importadas', resultado ->> 'ignoradas')
   from (select public.importar_escolas_cadastro_mestre(payload) resultado from dados_importacao_escolas_teste) repeticao),
  'true|0|1',
  'escola existente é ignorada sem atualização'
);
select is(
  (select count(*)::integer from public.escolas where codigo_sic = 'CSV-PGTAP-001'),
  1,
  'repetição não duplica a escola existente'
);
select is(
  (select public.importar_escolas_cadastro_mestre(jsonb_build_array(
    (payload -> 0) || jsonb_build_object('linha', 3, 'chave_origem_importacao', 'pgtap-escolas-atomic:3', 'cnpj', '', 'codigo_sic', 'CSV-ATOMIC-OK', 'codigo_mec', ''),
    (payload -> 0) || jsonb_build_object('linha', 4, 'chave_origem_importacao', 'pgtap-escolas-atomic:4', 'versao_template', '2', 'cnpj', '', 'codigo_sic', 'CSV-ATOMIC-BAD', 'codigo_mec', '')
  )) ->> 'sucesso' from dados_importacao_escolas_teste),
  'false',
  'uma linha inválida impede toda a gravação'
);
select is(
  (select count(*)::integer from public.escolas where codigo_sic in ('CSV-ATOMIC-OK', 'CSV-ATOMIC-BAD')),
  0,
  'carga inválida não deixa gravações parciais'
);
select is(
  (select concat_ws('|', (select count(*)::integer from public.escolas where codigo_sic = 'CSV-DUPLICADO')::text,
    (public.validar_importacao_escolas_cadastro_mestre(jsonb_build_array(
      (payload -> 0) || jsonb_build_object('linha', 5, 'chave_origem_importacao', 'pgtap-escolas-sic:5', 'cnpj', '', 'codigo_sic', 'CSV-DUPLICADO', 'codigo_mec', ''),
      (payload -> 0) || jsonb_build_object('linha', 6, 'chave_origem_importacao', 'pgtap-escolas-sic:6', 'cnpj', '', 'codigo_sic', 'CSV-DUPLICADO', 'codigo_mec', '')
    )) ->> 'invalidas'),
    (public.validar_importacao_escolas_cadastro_mestre(jsonb_build_array(
      (payload -> 0) || jsonb_build_object('linha', 5, 'chave_origem_importacao', 'pgtap-escolas-sic:5', 'cnpj', '', 'codigo_sic', 'CSV-DUPLICADO', 'codigo_mec', ''),
      (payload -> 0) || jsonb_build_object('linha', 6, 'chave_origem_importacao', 'pgtap-escolas-sic:6', 'cnpj', '', 'codigo_sic', 'CSV-DUPLICADO', 'codigo_mec', '')
    )) ->> 'novas'))
   from dados_importacao_escolas_teste),
  '0|0|2',
  'SIC repetido não invalida nem deduplica as linhas'
);
select is(
  (select concat_ws('|', resultado ->> 'sucesso', resultado ->> 'importadas')
   from (select public.importar_escolas_cadastro_mestre(jsonb_build_array(
     (payload -> 0) || jsonb_build_object('linha', 5, 'chave_origem_importacao', 'pgtap-escolas-sic:5', 'cnpj', '', 'codigo_sic', 'CSV-DUPLICADO', 'codigo_mec', ''),
     (payload -> 0) || jsonb_build_object('linha', 6, 'chave_origem_importacao', 'pgtap-escolas-sic:6', 'cnpj', '', 'codigo_sic', 'CSV-DUPLICADO', 'codigo_mec', '')
   )) resultado from dados_importacao_escolas_teste) carga),
  'true|2',
  'as duas escolas com SIC repetido são persistidas'
);
select is(
  (select concat_ws('|',
    ((select count(*) from public.redes_ensino) - redes)::text,
    ((select count(*) from public.territorios_comerciais) - territorios)::text,
    ((select count(*) from public.perfis_usuarios) - usuarios)::text)
   from dados_importacao_escolas_teste),
  '0|0|0',
  'importação não cria redes, territórios ou usuários'
);
select has_function('public', 'listar_redes_cadastro_mestre', array['text', 'integer', 'integer']);
select has_function('public', 'salvar_cadastro_rede_cadastro_mestre', array['jsonb']);
select is(
  (select count(*)::integer from public.listar_redes_cadastro_mestre(null, 1000, 0)),
  (select count(*)::integer from public.redes_ensino),
  'cadastro mestre de redes expõe todos os registros sem filtrar arquivamento'
);
select ok(
  (select rede ? 'criado_por' and rede ? 'atualizado_por' from public.listar_redes_cadastro_mestre(null, 1, 0) limit 1),
  'consulta mestre de redes retorna autoria do registro'
);
select ok(
  (select rede ? 'versao_registro' and rede ? 'arquivado_em' from public.listar_redes_cadastro_mestre(null, 1, 0) limit 1),
  'consulta mestre de redes retorna versão e arquivamento'
);
select throws_ok(
  $$update public.redes_ensino set nome = 'Alteração direta bloqueada' where codigo = 'IND-001'$$,
  '42501',
  'new row violates row-level security policy for table "redes_ensino"',
  'consultor não altera redes diretamente fora da API dedicada'
);
select lives_ok(
  $$select public.salvar_cadastro_rede_cadastro_mestre(jsonb_build_object(
    'codigo', 'PGTAP-REDE', 'nome', 'Rede pgTAP', 'tipo_rede', 'Privada',
    'congregacao', 'Não se aplica', 'descricao', 'Rede criada em teste',
    'observacoes', 'Cadastro mestre', 'situacao', 'active', 'codigo_municipio', '3550308',
    'complemento', 'Sede', 'microrregiao', 'São Paulo', 'mesorregiao', 'Metropolitana'
  ))$$,
  'usuário autenticado cadastra rede pela API dedicada'
);
select is(
  (select rede ->> 'codigo' from public.listar_redes_cadastro_mestre('PGTAP-REDE', 10, 0) limit 1),
  'PGTAP-REDE',
  'rede cadastrada aparece imediatamente na consulta mestre'
);
select lives_ok(
  $$select public.salvar_cadastro_rede_cadastro_mestre(jsonb_build_object(
    'id', (rede ->> 'id'), 'codigo', 'PGTAP-REDE', 'nome', 'Rede pgTAP editada',
    'tipo_rede', 'Privada', 'situacao', 'inactive'
  )) from public.listar_redes_cadastro_mestre('PGTAP-REDE', 10, 0) limit 1$$,
  'usuário autenticado edita rede pela API dedicada'
);
select is(
  (select rede ->> 'situacao' from public.listar_redes_cadastro_mestre('PGTAP-REDE', 10, 0) limit 1),
  'active',
  'edição preserva a situação existente da rede'
);
select throws_ok(
  $$select public.salvar_cadastro_rede_cadastro_mestre(jsonb_build_object(
    'id', id, 'codigo', codigo, 'nome', nome, 'tipo_rede', tipo_rede, 'situacao', 'inactive'
  )) from public.redes_ensino where lower(nome) = 'independente' and lower(tipo_rede) = 'independente'$$,
  '42501',
  'A rede técnica Independente não pode ter sua identidade ou situação alterada',
  'rede técnica Independente mantém situação protegida'
);
select throws_ok(
  $$select public.transicionar_oportunidade(
    (select id from public.oportunidades where numero = 'OPP-EDU-2026-0001'),
    'contrato',
    '{}'::jsonb,
    null
  )$$,
  '23514',
  'É necessário salvar uma simulação antes desta etapa',
  'transição bloqueia avanço sem simulador'
);

select throws_ok(
  $$update public.perfis_usuarios
    set ativo = false
    where id = '10000000-0000-4000-8000-000000000001'$$,
  '42501',
  'Somente administradores podem alterar papel ou acesso do usuário',
  'consultor não pode bloquear o próprio acesso'
);

set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000005","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000005';

select is(
  public.pode_gerenciar_dados_mestres(),
  true,
  'administrador pode alterar os dados compartilhados da rede'
);
select lives_ok(
  $$insert into public.territorios_comerciais (codigo, nome, regiao_comercial_id, vertical_negocio_id)
    select 'PGTAP-TERRITORIO', 'Território pgTAP', regiao.id, vertical.id
    from public.regioes_comerciais regiao
    cross join public.verticais_negocio vertical
    limit 1$$,
  'administrador consegue criar território'
);
select lives_ok(
  $$update public.territorios_comerciais
    set nome = 'Território pgTAP editado'
    where codigo = 'PGTAP-TERRITORIO'$$,
  'administrador consegue editar território'
);
select is(
  (select count(*)::integer from public.contatos),
  10,
  'administrador enxerga todos os contatos'
);

select lives_ok(
  $$update public.perfis_usuarios
    set ativo = false,
        situacao_comercial = 'inactive',
        arquivado_comercial_em = now()
    where id = '10000000-0000-4000-8000-000000000001'$$,
  'administrador consegue inativar o acesso completo'
);

set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';

select is(
  public.possui_papel_acesso(array['consultant']),
  false,
  'perfil inativo deixa de possuir papel efetivo'
);
select is(
  (select count(*)::integer from public.escolas),
  0,
  'perfil inativo não lê dados comerciais'
);
select is(
  (select count(*)::integer from public.contatos),
  0,
  'perfil inativo não lê contatos comerciais'
);

select * from finish();
rollback;
