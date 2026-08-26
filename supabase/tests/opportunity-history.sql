begin;

create extension if not exists pgtap with schema extensions;
select plan(14);

select has_table('public', 'historico_acoes_oportunidades', 'timeline comercial existe');
select has_column('public', 'historico_acoes_oportunidades', 'alteracoes', 'timeline armazena diferenças estruturadas');
select has_column('public', 'historico_acoes_oportunidades', 'autor_nome', 'timeline preserva o nome do autor');
select has_column('public', 'historico_acoes_oportunidades', 'chave_idempotencia', 'timeline possui idempotência');
select has_function('public', 'listar_historico_oportunidade', array['uuid','integer','timestamp with time zone','uuid'], 'leitura paginada existe');
select has_function('public', 'adicionar_nota_oportunidade', array['uuid','text','uuid'], 'criação imutável de nota existe');
select has_function('public', 'criar_oportunidade', array['jsonb','uuid'], 'cadastro transacional existe');
select has_function('public', 'atualizar_oportunidade', array['uuid','jsonb','uuid'], 'edição transacional existe');
select has_function('public', 'salvar_contexto_oportunidade', array['uuid','jsonb','uuid'], 'contexto transacional existe');
select has_function('public', 'salvar_respostas_mover', array['uuid','jsonb','uuid'], 'MOVER agrupado existe');

set local role postgres;
insert into public.historico_acoes_oportunidades (
  oportunidade_id, categoria, tipo_acao, autor_nome, nome_acao, descricao,
  alteracoes, chave_idempotencia
)
select id, 'opportunity', 'test.created', 'Teste pgTAP', 'Evento de teste',
       'Evento criado somente dentro da transação de teste.',
       '[{"campo":"teste","rotulo":"Teste","antes":null,"depois":"ok"}]'::jsonb,
       'pgtap-history-append-only'
from public.oportunidades order by criado_em limit 1;

insert into public.notas_oportunidades (oportunidade_id, conteudo)
select id, 'Nota criada somente dentro da transação de teste.'
from public.oportunidades order by criado_em limit 1;

select throws_ok(
  $$update public.historico_acoes_oportunidades set descricao = 'não permitido' where chave_idempotencia = 'pgtap-history-append-only'$$,
  '55000', 'O histórico comercial é imutável', 'histórico bloqueia atualização'
);
select throws_ok(
  $$delete from public.historico_acoes_oportunidades where chave_idempotencia = 'pgtap-history-append-only'$$,
  '55000', 'O histórico comercial é imutável', 'histórico bloqueia exclusão'
);
select throws_ok(
  $$update public.notas_oportunidades set conteudo = conteudo where conteudo = 'Nota criada somente dentro da transação de teste.'$$,
  '55000', 'Notas de oportunidade não podem ser alteradas ou removidas', 'notas bloqueiam edição'
);
select throws_ok(
  $$delete from public.notas_oportunidades where conteudo = 'Nota criada somente dentro da transação de teste.'$$,
  '55000', 'Physical deletion is disabled for commercial table notas_oportunidades', 'notas bloqueiam exclusão'
);

select * from finish();
rollback;
