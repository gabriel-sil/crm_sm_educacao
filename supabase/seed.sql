begin;

-- Local demonstration users. Change/remove these credentials outside local development.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  last_sign_in_at, raw_app_meta_data, raw_user_meta_data, is_super_admin,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  created_at, updated_at
)
values
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'matheus.silva@crm.edu.br', extensions.crypt('crm-demo-2026', extensions.gen_salt('bf', 12)), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Matheus Silva"}', false, '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'ana.costa@crm.edu.br', extensions.crypt('crm-demo-2026', extensions.gen_salt('bf', 12)), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Ana Costa"}', false, '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'rafael.lima@crm.edu.br', extensions.crypt('crm-demo-2026', extensions.gen_salt('bf', 12)), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Rafael Lima"}', false, '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'julia.mendes@crm.edu.br', extensions.crypt('crm-demo-2026', extensions.gen_salt('bf', 12)), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Júlia Mendes"}', false, '', '', '', '', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '10000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'admin@crm.edu.br', extensions.crypt('crm-demo-2026', extensions.gen_salt('bf', 12)), now(), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Administrador CRM"}', false, '', '', '', '', now(), now())
on conflict (id) do update set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = excluded.email_confirmed_at,
  raw_user_meta_data = excluded.raw_user_meta_data,
  confirmation_token = '',
  recovery_token = '',
  email_change_token_new = '',
  email_change = '',
  updated_at = now();

insert into auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  u.id,
  u.id::text,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email',
  now(),
  now(),
  now()
from auth.users u
where u.id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004',
  '10000000-0000-4000-8000-000000000005'
)
on conflict (provider_id, provider) do update
set identity_data = excluded.identity_data, updated_at = now();

insert into public.perfis_usuarios (
  id, nome_completo, email_corporativo, telefone, ativo,
  codigo_papel_acesso, matricula_funcional, cargo,
  gerente_id, diretor_id, situacao_comercial, arquivado_comercial_em
)
values
  ('10000000-0000-4000-8000-000000000001', 'Matheus Silva', 'matheus.silva@crm.edu.br', '(11) 99999-1001', true, 'consultant', 'CON-MS', 'Consultor Comercial', '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', 'active', null),
  ('10000000-0000-4000-8000-000000000002', 'Ana Costa', 'ana.costa@crm.edu.br', '(11) 99999-1002', true, 'regional_manager', 'CON-AC', 'Gerente Regional', '10000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000004', 'active', null),
  ('10000000-0000-4000-8000-000000000003', 'Rafael Lima', 'rafael.lima@crm.edu.br', '(31) 99999-1003', true, 'national_manager', 'CON-RL', 'Gerente Nacional', '10000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'active', null),
  ('10000000-0000-4000-8000-000000000004', 'Júlia Mendes', 'julia.mendes@crm.edu.br', '(21) 99999-1004', true, 'director', 'CON-JM', 'Diretora Comercial', null, null, 'active', null),
  ('10000000-0000-4000-8000-000000000005', 'Administrador CRM', 'admin@crm.edu.br', null, true, 'admin', null, null, null, null, null, null)
on conflict (id) do update
set nome_completo = excluded.nome_completo,
    email_corporativo = excluded.email_corporativo,
    telefone = excluded.telefone,
    ativo = excluded.ativo,
    codigo_papel_acesso = excluded.codigo_papel_acesso,
    matricula_funcional = excluded.matricula_funcional,
    cargo = excluded.cargo,
    gerente_id = excluded.gerente_id,
    diretor_id = excluded.diretor_id,
    situacao_comercial = excluded.situacao_comercial,
    arquivado_comercial_em = excluded.arquivado_comercial_em;

-- O seed suporta tanto o histórico local completo quanto o catálogo remoto
-- simplificado de regiões comerciais.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'regioes_comerciais' and column_name = 'codigo'
  ) then
    insert into public.regioes_comerciais (codigo, nome)
    values ('sudeste', 'Sudeste')
    on conflict (codigo) do update set nome = excluded.nome;
  else
    insert into public.regioes_comerciais (nome)
    values ('Sudeste')
    on conflict (nome) do update set nome = excluded.nome;
  end if;
end;
$$;

insert into public.territorios_comerciais (codigo, nome, regiao_comercial_id, vertical_negocio_id)
select territory.codigo, territory.nome, region.id, vertical.id
from (values
  ('CSP1', 'São Paulo Centro', 'Sudeste', 'Contrato'),
  ('CSP2', 'São Paulo Interior', 'Sudeste', 'Contrato'),
  ('CMG1', 'Minas Gerais', 'Sudeste', 'Contrato'),
  ('CRJ1', 'Rio de Janeiro', 'Sudeste', 'Contrato')
) territory(codigo, nome, region_name, vertical_nome)
join public.regioes_comerciais region on region.nome = territory.region_name
join public.verticais_negocio vertical on vertical.vertical = territory.vertical_nome
on conflict (codigo) do update set
  nome = excluded.nome, regiao_comercial_id = excluded.regiao_comercial_id, vertical_negocio_id = excluded.vertical_negocio_id;

update public.perfis_usuarios perfil
set territorio_comercial_id = territorio.id
from (values
  ('CON-MS', 'CSP1'),
  ('CON-AC', 'CSP2'),
  ('CON-RL', 'CMG1'),
  ('CON-JM', 'CRJ1')
) atribuicao(matricula_funcional, codigo_territorio)
join public.territorios_comerciais territorio
  on territorio.codigo = atribuicao.codigo_territorio
where perfil.matricula_funcional = atribuicao.matricula_funcional;

insert into public.redes_ensino (
  codigo, nome, tipo_rede, congregacao, descricao, observacoes
)
values
  ('RLS-001', 'Rede La Salle', 'Confessional', 'Irmãos Lassalistas', 'Rede de educação básica confessional.', 'Carteira estratégica.'),
  ('MAR-014', 'Maristas', 'Confessional', 'Irmãos Maristas', 'Rede educacional marista.', 'Expansão em andamento.'),
  ('RSM-022', 'Rede Santa Maria', 'Confessional', 'Irmãs de Santa Maria', 'Rede de escolas confessionais.', 'Relacionamento consolidado.'),
  ('SAL-008', 'Salesianos', 'Confessional', 'Salesianos de Dom Bosco', 'Rede salesiana de educação básica.', ''),
  ('RSJ-006', 'Rede São José', 'Confessional', 'Irmãs de São José', 'Rede confessional regional.', ''),
  ('IND-001', 'Independente', 'Independente', 'Não se aplica', 'Escolas sem vínculo de rede.', ''),
  ('HOR-011', 'Rede Horizonte', 'Privada', 'Não se aplica', 'Grupo privado de educação básica.', ''),
  ('JES-003', 'Jesuítas', 'Confessional', 'Companhia de Jesus', 'Rede jesuíta de educação.', '')
on conflict (codigo) do update set
  nome = excluded.nome,
  tipo_rede = excluded.tipo_rede,
  congregacao = excluded.congregacao,
  descricao = excluded.descricao,
  observacoes = excluded.observacoes;

insert into public.produtos (
  codigo, nome, categoria, subcategoria, linha_produto, descricao
)
values
  ('educamos', 'Sistema Educamos', 'core', 'Sistema de ensino', 'Sistemas', 'Ecossistema de soluções para ensino, aprendizagem e gestão.'),
  ('ecos', 'Ecos', 'core', 'Sistema de ensino', 'Sistemas', 'Solução didática física e digital.'),
  ('ecos-campus', 'Ecos Campus', 'core', 'Sistema de ensino', 'Sistemas', 'Composição de sistema de ensino para organização pedagógica.'),
  ('livros', 'Livros didáticos', 'core', 'Didáticos', 'Didáticos', 'Materiais didáticos para continuidade pedagógica.'),
  ('udp', 'UDP', 'complementary', 'Bilíngue', 'Complementares', 'UDP Bilingual Program.'),
  ('sentir-pensar', 'Sentir e Pensar', 'complementary', 'Socioemocional', 'Complementares', 'Solução socioemocional.'),
  ('valorizar-cuidar', 'Valorizar e Cuidar', 'complementary', 'Educação financeira', 'Complementares', 'Educação financeira.'),
  ('semear', 'Semear Juntos', 'complementary', 'Religião', 'Complementares', 'Ensino religioso para anos iniciais.'),
  ('caminhar', 'Caminhar Juntos', 'complementary', 'Religião', 'Complementares', 'Ensino religioso para anos iniciais.'),
  ('construir', 'Construir Juntos', 'complementary', 'Religião', 'Complementares', 'Ensino religioso para anos finais.'),
  ('educamos-ingles', 'Educamos Inglês', 'complementary', 'Idiomas', 'Complementares', 'Complementar de inglês.'),
  ('educamos-filosofia', 'Educamos Filosofia', 'complementary', 'Filosofia', 'Complementares', 'Complementar de filosofia.'),
  ('ecos-espanhol', 'Ecos Espanhol', 'complementary', 'Idiomas', 'Complementares', 'Complementar de espanhol.'),
  ('ecos-filosofia', 'Ecos Filosofia', 'complementary', 'Filosofia', 'Complementares', 'Complementar de filosofia.'),
  ('ecos-ingles', 'Ecos Inglês', 'complementary', 'Idiomas', 'Complementares', 'Complementar de inglês.'),
  ('literatura', 'Literatura', 'complementary', 'Literatura', 'Complementares', 'Acervo literário para formação leitora.')
on conflict (codigo) do update set
  nome = excluded.nome,
  categoria = excluded.categoria,
  subcategoria = excluded.subcategoria,
  linha_produto = excluded.linha_produto,
  descricao = excluded.descricao;

insert into public.segmentos_elegiveis_produtos (produto_id, segmento_ensino_id)
select product.id, segmento.id
from public.produtos product
cross join public.segmentos_ensino segmento
on conflict do nothing;

insert into public.versoes_parametros_comerciais (
  versao, ano_campanha, taxa_frete_base, taxa_ecommerce_padrao,
  taxa_perdas, taxa_despesas_gerais_administrativas, taxa_impostos, margem_minima, margem_atencao,
  parametros_aplicados, inicio_vigencia
)
values (
  1, 2026, 0.030000, 0.050000, 0.015000, 0.080000, 0.340000,
  0.180000, 0.240000,
  '{"description":"Política comercial inicial do CRM SM Educação","currency":"BRL"}',
  date '2026-01-01'
)
on conflict (versao) do update set parametros_aplicados = excluded.parametros_aplicados;

insert into public.condicoes_comerciais_produtos (
  versao_parametros_id, produto_id, preco, custo_unitario, curva_utilizacao
)
select
  versao.id,
  product.id,
  case product.codigo
    when 'educamos' then 980.00 when 'ecos' then 890.00
    when 'ecos-campus' then 1120.00 when 'livros' then 620.00
    when 'udp' then 410.00 else 180.00
  end,
  case product.categoria when 'core' then 310.00 else 55.00 end,
  1
from public.versoes_parametros_comerciais versao
cross join public.produtos product
where versao.versao = 1
on conflict (versao_parametros_id, produto_id) do nothing;

insert into public.alcadas_aprovacao (versao_parametros_id, codigo_papel_acesso, desconto_maximo)
select versao.id, tier.codigo_papel_acesso, tier.desconto_maximo
from public.versoes_parametros_comerciais versao
cross join (values
  ('consultant', 0.10::numeric),
  ('regional_manager', 0.20::numeric),
  ('national_manager', 0.30::numeric),
  ('director', 0.45::numeric),
  ('admin', null::numeric)
) tier(codigo_papel_acesso, desconto_maximo)
where versao.versao = 1
on conflict (versao_parametros_id, codigo_papel_acesso) do nothing;

insert into public.escolas (
  codigo_escola, nome_escola, razao_social, nome_fantasia, cnpj, codigo_sic,
  codigo_mec, segmento, porte, site, situacao_cadastro, rede_ensino_id, quantidade_alunos
)
select dados.codigo_escola, dados.nome_escola, dados.razao_social, dados.nome_fantasia,
  dados.cnpj, dados.codigo_sic, dados.codigo_mec, dados.segmento, dados.porte,
  dados.site, dados.situacao_cadastro, rede.id, dados.quantidade_alunos
from (values
  ('ESC-00001', 'Colégio La Salle Paulista', 'Sociedade Educacional La Salle Ltda.', 'Colégio La Salle Paulista', '12345678000190', 'SIC-4101', '35100001', 'Educação Básica', '1840 alunos', 'www.colegiolasallepaulista.edu.br', 'active_customer', 'RLS-001', 1840),
  ('ESC-00002', 'Colégio Marista Arquidiocesano', 'União Sul Brasileira de Educação e Ensino', 'Marista Arquidiocesano', '23456789000121', 'SIC-4102', '35100002', 'Educação Básica', '3260 alunos', 'www.colegiomaristaarquidiocesano.edu.br', 'active_customer', 'MAR-014', 3260),
  ('ESC-00003', 'Colégio Santa Maria', 'Instituto das Irmãs de Santa Maria', 'Colégio Santa Maria', '34567890000132', 'SIC-4103', '35100003', 'Educação Básica', '1450 alunos', 'www.colegiosantamaria.edu.br', 'active_customer', 'RSM-022', 1450),
  ('ESC-00004', 'Colégio Salesiano Dom Bosco', 'Inspetoria Salesiana de São Paulo', 'Salesiano Dom Bosco', '45678901000143', 'SIC-4104', '35100004', 'Educação Básica', '2120 alunos', 'www.colegiosalesianodombosco.edu.br', 'active_customer', 'SAL-008', 2120),
  ('ESC-00005', 'Colégio Nossa Senhora das Dores', 'Associação Educacional Nossa Senhora das Dores', 'Colégio das Dores', '56789012000154', 'SIC-4105', '35100005', 'Educação Básica', '980 alunos', 'www.colegionossasenhoradasdores.edu.br', 'active_customer', 'RSM-022', 980),
  ('ESC-00006', 'Colégio São José', 'Associação Educacional São José', 'Colégio São José', '67890123000165', 'SIC-4106', '35100006', 'Educação Básica', '720 alunos', 'www.colegiosaojose.edu.br', 'included', 'RSJ-006', 720),
  ('ESC-00007', 'Escola Crescer', 'Escola Crescer Educação Infantil Ltda.', 'Escola Crescer', '78901234000176', 'SIC-4107', '35100007', 'Educação Infantil', '410 alunos', 'www.escolacrescer.edu.br', 'included', 'IND-001', 410),
  ('ESC-00008', 'Colégio Horizonte', 'Horizonte Educação S.A.', 'Colégio Horizonte', '89012345000187', 'SIC-4108', '35100008', 'Educação Básica', '1120 alunos', 'www.colegiohorizonte.edu.br', 'included', 'HOR-011', 1120),
  ('ESC-00009', 'Colégio Padre Anchieta', 'Fundação Educacional Anchieta', 'Colégio Padre Anchieta', '90123456000198', 'SIC-4109', '35100009', 'Educação Básica', '1560 alunos', 'www.colegiopadreanchieta.edu.br', 'active_customer', 'JES-003', 1560),
  ('ESC-00010', 'Colégio Monte Sinai', 'Monte Sinai Educação Ltda.', 'Colégio Monte Sinai', '01234567000109', 'SIC-4110', '35100010', 'Educação Básica', '650 alunos', 'www.colegiomontesinai.edu.br', 'pending_inactivation', 'IND-001', 650)
) dados(codigo_escola, nome_escola, razao_social, nome_fantasia, cnpj, codigo_sic,
  codigo_mec, segmento, porte, site, situacao_cadastro, codigo_rede, quantidade_alunos)
join public.redes_ensino rede on rede.codigo = dados.codigo_rede
on conflict (codigo_escola) do update set
  nome_escola = excluded.nome_escola,
  razao_social = excluded.razao_social,
  nome_fantasia = excluded.nome_fantasia,
  cnpj = excluded.cnpj,
  codigo_sic = excluded.codigo_sic,
  codigo_mec = excluded.codigo_mec,
  segmento = excluded.segmento,
  porte = excluded.porte,
  site = excluded.site,
  situacao_cadastro = excluded.situacao_cadastro,
  rede_ensino_id = excluded.rede_ensino_id,
  quantidade_alunos = excluded.quantidade_alunos;

insert into public.vinculos_comerciais_escolas (
  escola_id, territorio_comercial_id, consultor_id, inicio_vigencia, origem, motivo
)
select school.id, territory.id, consultant.id, date '2026-01-01', 'seed', 'Carteira inicial'
from (values
  ('ESC-00001', 'CSP1', 'CON-MS'),
  ('ESC-00002', 'CSP2', 'CON-AC'),
  ('ESC-00003', 'CSP1', 'CON-RL'),
  ('ESC-00004', 'CMG1', 'CON-MS'),
  ('ESC-00005', 'CMG1', 'CON-JM'),
  ('ESC-00006', 'CRJ1', 'CON-AC'),
  ('ESC-00007', 'CSP2', 'CON-RL'),
  ('ESC-00008', 'CSP1', 'CON-MS'),
  ('ESC-00009', 'CSP2', 'CON-JM'),
  ('ESC-00010', 'CRJ1', 'CON-AC')
) assignment(codigo_escola, territory_code, matricula_funcional)
join public.escolas school on school.codigo_escola = assignment.codigo_escola
join public.territorios_comerciais territory on territory.codigo = assignment.territory_code
join public.perfis_usuarios consultant on consultant.matricula_funcional = assignment.matricula_funcional
where not exists (
  select 1 from public.vinculos_comerciais_escolas existing
  where existing.escola_id = school.id and existing.fim_vigencia is null
);

insert into public.enderecos_escolas (
  escola_id, tipo_endereco, cep, uf, municipio, logradouro, numero_logradouro, bairro
)
select
  school.id, 'primary', data.cep, data.uf, data.municipio,
  'Avenida Educacional', data.numero_logradouro, 'Centro'
from (values
  ('ESC-00001', '01000-000', 'SP', 'São Paulo', '101'),
  ('ESC-00002', '02000-000', 'SP', 'São Paulo', '102'),
  ('ESC-00003', '03000-000', 'SP', 'São Paulo', '103'),
  ('ESC-00004', '04000-000', 'MG', 'Belo Horizonte', '104'),
  ('ESC-00005', '05000-000', 'MG', 'Belo Horizonte', '105'),
  ('ESC-00006', '06000-000', 'RJ', 'Rio de Janeiro', '106'),
  ('ESC-00007', '07000-000', 'SP', 'Campinas', '107'),
  ('ESC-00008', '08000-000', 'SP', 'Santos', '108'),
  ('ESC-00009', '09000-000', 'SP', 'São Paulo', '109'),
  ('ESC-00010', '10000-000', 'PR', 'Curitiba', '110')
) data(codigo_escola, cep, uf, municipio, numero_logradouro)
join public.escolas school on school.codigo_escola = data.codigo_escola
where not exists (
  select 1 from public.enderecos_escolas existing
  where existing.escola_id = school.id and existing.tipo_endereco = 'primary'
);

insert into public.contatos (
  escola_id, nome_completo, cargo, email,
  papel_relacionamento, principal, inicio_vigencia
)
select
  school.id, data.nome_completo, data.cargo, data.email,
  data.papel_relacionamento, true, date '2026-01-01'
from (values
  ('ESC-00001', 'Carlos Andrade', 'CEO', 'Decisor', 'carlos.andrade@atlasconstrucoes.com.br'),
  ('ESC-00002', 'Fernanda Lima', 'Diretora Financeira', 'Decisora financeira', 'fernanda.lima@grupoorion.com.br'),
  ('ESC-00003', 'Ricardo Souza', 'Gerente de TI', 'Influenciador técnico', 'ricardo.souza@zetatech.com.br'),
  ('ESC-00004', 'Pedro Henrique', 'Diretor', 'Decisor', 'pedro.henrique@alpha.com.br'),
  ('ESC-00005', 'Marina Reis', 'COO', 'Decisora', 'marina.reis@buildcorp.com.br'),
  ('ESC-00006', 'Lucas Pinheiro', 'Sócio', 'Decisor', 'lucas.pinheiro@obrasecia.com.br'),
  ('ESC-00007', 'Sofia Martins', 'CFO', 'Decisora financeira', 'sofia.martins@inovaconstrutora.com.br'),
  ('ESC-00008', 'Diego Vieira', 'Diretor Comercial', 'Patrocinador', 'diego.vieira@grupoprime.com.br'),
  ('ESC-00009', 'Renata Alves', 'VP', 'Patrocinadora', 'renata.alves@gruposigma.com.br'),
  ('ESC-00010', 'Bruno Lacerda', 'Sócio-fundador', 'Decisor', 'bruno.lacerda@projetoforte.com.br')
) data(codigo_escola, nome_completo, cargo, papel_relacionamento, email)
join public.escolas school on school.codigo_escola = data.codigo_escola
where not exists (
  select 1 from public.contatos existing where lower(existing.email) = lower(data.email)
);

with school_totals(codigo_escola, total_students) as (
  values
    ('ESC-00001', 1840), ('ESC-00002', 3260), ('ESC-00003', 1450),
    ('ESC-00004', 2120), ('ESC-00005', 980), ('ESC-00006', 720),
    ('ESC-00007', 410), ('ESC-00008', 1120), ('ESC-00009', 1560),
    ('ESC-00010', 650)
), distribution(segment_code, ratio) as (
  values
    ('educacao_infantil', 0.20::numeric),
    ('fundamental_anos_iniciais', 0.32::numeric),
    ('fundamental_anos_finais', 0.28::numeric),
    ('ensino_medio', 0.20::numeric)
)
insert into public.historico_matriculas_escolas (
  escola_id, ano_letivo, segmento_ensino_id, quantidade_alunos, medido_em, origem
)
select
  school.id, 2026, segmento.id, round(total.total_students * distribution.ratio)::integer,
  timestamptz '2026-01-01 12:00:00+00', 'seed'
from school_totals total
join public.escolas school on school.codigo_escola = total.codigo_escola
cross join distribution
join public.segmentos_ensino segmento on segmento.codigo = distribution.segment_code
on conflict (escola_id, ano_letivo, segmento_ensino_id, (coalesce(serie, ''))) do update
set quantidade_alunos = excluded.quantidade_alunos, medido_em = excluded.medido_em;

insert into public.perfis_comerciais_escolas (
  escola_id, classificacao, faixa_alunos, pontuacao_comercial, pontuacao_total,
  potencial, pontuacao_saude, temperatura_relacionamento, sinal_risco,
  potencial_crescimento, conta_estrategica, tipo_carteira
)
select
  school.id,
  data.classificacao,
  data.faixa_alunos,
  data.pontuacao_comercial,
  least(100, data.pontuacao_comercial + 4),
  data.potencial,
  data.pontuacao_comercial,
  case when data.pontuacao_comercial >= 80 then 'Quente' else 'Morna' end,
  case when data.pontuacao_comercial < 50 then 'Alto' else 'Baixo' end,
  data.potencial,
  data.classificacao = 'premium',
  case when school.situacao_cadastro = 'active_customer' then 'base' else 'prospecting' end
from (values
  ('ESC-00001', 'premium', 'Faixa 4', 85, 'Alto'),
  ('ESC-00002', 'premium', 'Faixa 5', 91, 'Alto'),
  ('ESC-00003', 'premium', 'Faixa 4', 78, 'Alto'),
  ('ESC-00004', 'premium', 'Faixa 5', 88, 'Alto'),
  ('ESC-00005', 'intermediate', 'Faixa 3', 72, 'Médio'),
  ('ESC-00006', 'intermediate', 'Faixa 2', 67, 'Médio'),
  ('ESC-00007', 'popular', 'Faixa 1', 58, 'Médio'),
  ('ESC-00008', 'intermediate', 'Faixa 3', 74, 'Médio'),
  ('ESC-00009', 'premium', 'Faixa 4', 82, 'Alto'),
  ('ESC-00010', 'intermediate', 'Faixa 2', 43, 'Médio')
) data(codigo_escola, classificacao, faixa_alunos, pontuacao_comercial, potencial)
join public.escolas school on school.codigo_escola = data.codigo_escola
on conflict (escola_id) do update set
  classificacao = excluded.classificacao,
  faixa_alunos = excluded.faixa_alunos,
  pontuacao_comercial = excluded.pontuacao_comercial,
  pontuacao_total = excluded.pontuacao_total,
  potencial = excluded.potencial,
  pontuacao_saude = excluded.pontuacao_saude,
  temperatura_relacionamento = excluded.temperatura_relacionamento,
  sinal_risco = excluded.sinal_risco,
  potencial_crescimento = excluded.potencial_crescimento,
  conta_estrategica = excluded.conta_estrategica,
  tipo_carteira = excluded.tipo_carteira;

insert into public.oportunidades (
  numero, escola_id, funil_comercial_id, etapa_funil_id, consultor_responsavel_id,
  tipo_oportunidade, titulo, descricao, valor, probabilidade,
  proxima_reuniao_em, previsao_fechamento_em, criado_em, atualizado_em,
  criado_por, atualizado_por
)
select
  data.numero,
  school.id,
  pipeline.id,
  stage.id,
  consultant.id,
  data.tipo_oportunidade,
  data.titulo,
  data.descricao,
  data.valor,
  data.probabilidade,
  data.proxima_reuniao_em,
  data.proxima_reuniao_em,
  data.criado_em,
  data.criado_em,
  consultant.id,
  consultant.id
from (values
  ('OPP-EDU-2026-0001', 'ESC-00001', 'CON-MS', 'negociacao', 'renewal', 'Renovação — Sistema Educamos', 'Gestão financeira e integração com ERP para obras.', 48000::numeric, 0.55::numeric, timestamptz '2026-05-12 13:00:00+00', timestamptz '2026-06-29 13:00:00+00'),
  ('OPP-EDU-2026-0002', 'ESC-00002', 'CON-AC', 'contrato', 'expansion', 'Expansão — Ecos', 'Modernização financeira enterprise.', 120000, 0.65, timestamptz '2026-05-05 13:00:00+00', timestamptz '2026-06-30 13:00:00+00'),
  ('OPP-EDU-2026-0003', 'ESC-00003', 'CON-RL', 'negociacao', 'new_sale', 'Nova Venda — Ecos Campus', 'Consolidação de processos operacionais.', 55000, 0.75, timestamptz '2026-05-18 13:00:00+00', timestamptz '2026-06-28 13:00:00+00'),
  ('OPP-EDU-2026-0004', 'ESC-00004', 'CON-MS', 'ganho', 'cross_sell', 'Cross Sell — Livros didáticos', 'Implantação Enterprise.', 185000, 0.85, timestamptz '2026-04-11 13:00:00+00', timestamptz '2026-07-02 13:00:00+00'),
  ('OPP-EDU-2026-0005', 'ESC-00005', 'CON-JM', 'contrato', 'renewal', 'Renovação — Sistema Educamos', 'Plataforma de gestão de obras.', 110000, 0.55, timestamptz '2026-05-09 13:00:00+00', timestamptz '2026-07-01 13:00:00+00'),
  ('OPP-EDU-2026-0006', 'ESC-00006', 'CON-AC', 'proposta', 'expansion', 'Expansão — Ecos', 'Diagnóstico comercial.', 45000, 0.65, timestamptz '2026-05-14 13:00:00+00', timestamptz '2026-06-29 13:00:00+00'),
  ('OPP-EDU-2026-0007', 'ESC-00007', 'CON-RL', 'proposta', 'new_sale', 'Nova Venda — Ecos Campus', 'Visibilidade financeira em obras.', 60000, 0.75, timestamptz '2026-05-21 13:00:00+00', timestamptz '2026-07-03 13:00:00+00'),
  ('OPP-EDU-2026-0008', 'ESC-00008', 'CON-MS', 'proposta', 'cross_sell', 'Cross Sell — Livros didáticos', 'Dados comerciais unificados.', 72000, 0.85, timestamptz '2026-05-24 13:00:00+00', timestamptz '2026-06-30 13:00:00+00'),
  ('OPP-EDU-2026-0009', 'ESC-00009', 'CON-JM', 'negociacao', 'renewal', 'Renovação — Sistema Educamos', 'Automação de indicadores.', 65000, 0.55, timestamptz '2026-05-20 13:00:00+00', timestamptz '2026-07-01 13:00:00+00'),
  ('OPP-EDU-2026-0010', 'ESC-00010', 'CON-AC', 'perdido', 'expansion', 'Expansão — Ecos', 'Planejamento integrado.', 65000, 0.65, timestamptz '2026-05-30 13:00:00+00', timestamptz '2026-07-04 13:00:00+00'),
  ('OPP-EDU-2026-0011', 'ESC-00001', 'CON-AC', 'proposta', 'new_sale', 'Nova Venda — Ecos Campus', 'Expansão para novas obras e módulos de engenharia.', 76000, 0.75, timestamptz '2026-06-01 13:00:00+00', timestamptz '2026-07-06 13:00:00+00'),
  ('OPP-EDU-2026-0012', 'ESC-00002', 'CON-MS', 'negociacao', 'cross_sell', 'Cross Sell — Livros didáticos', 'Renovação e ampliação de licenças Enterprise.', 88000, 0.85, timestamptz '2026-06-03 13:00:00+00', timestamptz '2026-07-08 13:00:00+00'),
  ('OPP-EDU-2026-0013', 'ESC-00003', 'CON-RL', 'contrato', 'renewal', 'Renovação — Sistema Educamos', 'Módulo de analytics e governança de dados.', 35000, 0.55, timestamptz '2026-06-06 13:00:00+00', timestamptz '2026-07-10 13:00:00+00')
) data(numero, codigo_escola, matricula_funcional, stage_code, tipo_oportunidade, titulo, descricao, valor, probabilidade, criado_em, proxima_reuniao_em)
join public.escolas school on school.codigo_escola = data.codigo_escola
join public.funis_comerciais pipeline on pipeline.codigo = 'prospecting'
join public.etapas_funis stage on stage.funil_comercial_id = pipeline.id and stage.codigo = data.stage_code
join public.perfis_usuarios consultant on consultant.matricula_funcional = data.matricula_funcional
on conflict (numero) do update set
  escola_id = excluded.escola_id,
  funil_comercial_id = excluded.funil_comercial_id,
  etapa_funil_id = excluded.etapa_funil_id,
  consultor_responsavel_id = excluded.consultor_responsavel_id,
  tipo_oportunidade = excluded.tipo_oportunidade,
  titulo = excluded.titulo,
  descricao = excluded.descricao,
  valor = excluded.valor,
  probabilidade = excluded.probabilidade,
  proxima_reuniao_em = excluded.proxima_reuniao_em,
  previsao_fechamento_em = excluded.previsao_fechamento_em;

insert into public.contextos_oportunidades (
  oportunidade_id, dores, necessidades, objetivo, concorrente_atual,
  estrategia_comercial, resumo_executivo, observacoes, criado_por, atualizado_por
)
select
  opportunity.id,
  'Processos pedagógicos e comerciais descentralizados.',
  'Visibilidade de indicadores e evolução da aprendizagem.',
  'Modernizar a operação educacional e apoiar o crescimento da escola.',
  'Solução atual fragmentada',
  'Conectar a necessidade pedagógica ao potencial de expansão da escola.',
  'Escola com aderência às soluções educacionais e interlocução ativa com o consultor.',
  'Acompanhar o calendário pedagógico e o comitê da rede.',
  opportunity.criado_por,
  opportunity.criado_por
from public.oportunidades opportunity
where opportunity.numero like 'OPP-EDU-2026-%'
on conflict (oportunidade_id) do update set
  dores = excluded.dores,
  necessidades = excluded.necessidades,
  objetivo = excluded.objetivo,
  concorrente_atual = excluded.concorrente_atual,
  estrategia_comercial = excluded.estrategia_comercial,
  resumo_executivo = excluded.resumo_executivo,
  observacoes = excluded.observacoes;

insert into public.vinculos_oportunidades_contatos (
  oportunidade_id, contato_id, papel_participacao, principal, criado_por
)
select
  opportunity.id,
  school_contact.id,
  school_contact.papel_relacionamento,
  true,
  opportunity.criado_por
from public.oportunidades opportunity
join public.contatos school_contact
  on school_contact.escola_id = opportunity.escola_id
 and school_contact.principal
 and school_contact.arquivado_em is null
 and school_contact.fim_vigencia is null
where opportunity.numero like 'OPP-EDU-2026-%'
on conflict (oportunidade_id, contato_id) do update
set papel_participacao = excluded.papel_participacao, principal = excluded.principal;

insert into public.historico_etapas_oportunidades (
  oportunidade_id, etapa_destino_id, motivo, metadados, alterado_por, alterado_em
)
select
  opportunity.id,
  opportunity.etapa_funil_id,
  'Carga inicial controlada',
  '{"source":"seed"}'::jsonb,
  opportunity.criado_por,
  opportunity.criado_em
from public.oportunidades opportunity
where opportunity.numero like 'OPP-EDU-2026-%'
  and not exists (
    select 1
    from public.historico_etapas_oportunidades event
    where event.oportunidade_id = opportunity.id
      and event.metadados ->> 'source' = 'seed'
  );

insert into public.versoes_matriz_core (
  oportunidade_id, versao, origem, atual, criado_por
)
select opportunity.id, 1, 'products', true, opportunity.criado_por
from public.oportunidades opportunity
where opportunity.numero like 'OPP-EDU-2026-%'
  and not exists (
    select 1 from public.versoes_matriz_core existing
    where existing.oportunidade_id = opportunity.id
  );

insert into public.linhas_matriz_core (
  versao_matriz_id, segmento_ensino_id, serie, quantidade_alunos,
  produto_core_id, quantidade_disciplinas, ordem_exibicao
)
select
  matrix.id,
  segmento.id,
  '1º ano',
  coalesce((
    select enrollment.quantidade_alunos
    from public.historico_matriculas_escolas enrollment
    where enrollment.escola_id = opportunity.escola_id
      and enrollment.segmento_ensino_id = segmento.id
      and enrollment.ano_letivo = 2026
    limit 1
  ), 0),
  product.id,
  1,
  1
from public.versoes_matriz_core matrix
join public.oportunidades opportunity on opportunity.id = matrix.oportunidade_id
join public.segmentos_ensino segmento on segmento.codigo = 'fundamental_anos_iniciais'
join public.produtos product on product.codigo = case
  when right(opportunity.numero, 1) in ('1', '5', '9', '3') then 'educamos'
  when right(opportunity.numero, 1) in ('2', '6', '0') then 'ecos'
  when right(opportunity.numero, 1) in ('3', '7') then 'ecos-campus'
  else 'livros'
end
where opportunity.numero like 'OPP-EDU-2026-%'
  and matrix.atual
  and not exists (
    select 1 from public.linhas_matriz_core existing
    where existing.versao_matriz_id = matrix.id
  );

insert into public.condicoes_anuais_matriz_core (linha_core_id, ano_contrato, taxa_desconto)
select row.id, year_number, case when year_number = 1 then 0.05 else 0 end
from public.linhas_matriz_core row
join public.versoes_matriz_core matrix on matrix.id = row.versao_matriz_id
join public.oportunidades opportunity on opportunity.id = matrix.oportunidade_id
cross join generate_series(1, 3) year_number
where opportunity.numero like 'OPP-EDU-2026-%'
on conflict (linha_core_id, ano_contrato) do nothing;

insert into public.contratos (
  numero_contrato, escola_id, oportunidade_id, contato_signatario_id,
  titulo, situacao, data_inicio, data_fim, valor_total
)
select
  data.numero_contrato,
  school.id,
  opportunity.id,
  school_contact.id,
  data.titulo,
  data.situacao,
  data.data_inicio,
  data.data_fim,
  opportunity.valor
from (values
  ('CTR-LASALLE-2026', 'ESC-00001', 'OPP-EDU-2026-0001', 'Contrato Plataforma Educacional 2026', 'active', date '2026-01-01', date '2026-12-31'),
  ('CTR-MARISTA-2026', 'ESC-00002', 'OPP-EDU-2026-0002', 'Contrato Conteúdo Digital 2026', 'renewal', date '2025-01-01', date '2025-12-31')
) data(numero_contrato, codigo_escola, opportunity_number, titulo, situacao, data_inicio, data_fim)
join public.escolas school on school.codigo_escola = data.codigo_escola
join public.oportunidades opportunity on opportunity.numero = data.opportunity_number
left join public.contatos school_contact
  on school_contact.escola_id = school.id
 and school_contact.principal
 and school_contact.arquivado_em is null
 and school_contact.fim_vigencia is null
on conflict (numero_contrato) do update set
  escola_id = excluded.escola_id,
  oportunidade_id = excluded.oportunidade_id,
  contato_signatario_id = excluded.contato_signatario_id,
  titulo = excluded.titulo,
  situacao = excluded.situacao,
  data_inicio = excluded.data_inicio,
  data_fim = excluded.data_fim,
  valor_total = excluded.valor_total;

insert into auditoria.alteracoes_registros (
  nome_schema, nome_tabela, registro_id, operacao, perfil_responsavel_id,
  origem_requisicao, valores_anteriores, valores_novos, alterado_em
)
select
  'public',
  'schools',
  school.id::text,
  'UPDATE',
  history.actor_id,
  'seed_history',
  history.valores_anteriores,
  history.valores_novos,
  history.alterado_em
from (values
  ('ESC-00001', '10000000-0000-4000-8000-000000000002'::uuid, '{"territory":"CSP2"}'::jsonb, '{"territory":"CSP1"}'::jsonb, timestamptz '2026-06-21 13:00:00+00'),
  ('ESC-00001', '10000000-0000-4000-8000-000000000001'::uuid, '{"account_status":"included"}'::jsonb, '{"account_status":"active_customer"}'::jsonb, timestamptz '2026-05-12 13:00:00+00'),
  ('ESC-00002', '10000000-0000-4000-8000-000000000002'::uuid, '{"consultant":"Matheus Silva"}'::jsonb, '{"consultant":"Ana Costa"}'::jsonb, timestamptz '2026-06-14 13:00:00+00')
) history(codigo_escola, actor_id, valores_anteriores, valores_novos, alterado_em)
join public.escolas school on school.codigo_escola = history.codigo_escola
where not exists (
  select 1 from auditoria.alteracoes_registros existing
  where existing.origem_requisicao = 'seed_history'
    and existing.registro_id = school.id::text
    and existing.alterado_em = history.alterado_em
);

commit;
