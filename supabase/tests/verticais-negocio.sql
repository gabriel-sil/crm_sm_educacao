begin;

create extension if not exists pgtap with schema extensions;
select plan(11);

select has_table('public', 'verticais_negocio', 'a tabela de verticais existe');

select is(
  (select count(*)::integer
   from information_schema.columns
   where table_schema = 'public' and table_name = 'verticais_negocio'),
  4,
  'verticais_negocio possui somente quatro colunas'
);

select has_column('public', 'verticais_negocio', 'id', 'a coluna id existe');
select has_column('public', 'verticais_negocio', 'vertical', 'a coluna vertical existe');
select has_column('public', 'verticais_negocio', 'criado_em', 'a coluna criado_em existe');
select has_column('public', 'verticais_negocio', 'atualizado_em', 'a coluna atualizado_em existe');

select is(
  (select array_agg(vertical order by vertical) from public.verticais_negocio),
  array['Adoção', 'Contrato']::text[],
  'existem exatamente as verticais Adoção e Contrato'
);

select is(
  (select count(*)::integer
   from public.territorios_comerciais territorio
   join public.verticais_negocio vertical on vertical.id = territorio.vertical_negocio_id
   where vertical.vertical = 'Contrato'),
  (select count(*)::integer from public.territorios_comerciais),
  'todos os territórios permanecem vinculados a Contrato'
);

select throws_ok(
  $$insert into public.verticais_negocio (vertical) values ('Outra')$$,
  '23514',
  'new row for relation "verticais_negocio" violates check constraint "validacao_verticais_negocio_vertical"',
  'a tabela rejeita valores fora das duas verticais permitidas'
);

select throws_ok(
  $$insert into public.verticais_negocio (vertical) values ('Contrato')$$,
  '23505',
  'duplicate key value violates unique constraint "chave_unica_verticais_negocio_vertical"',
  'a tabela rejeita a repetição de uma vertical'
);

update public.verticais_negocio
set atualizado_em = '2000-01-01 00:00:00+00'
where vertical = 'Contrato';

select ok(
  (select atualizado_em > '2000-01-01 00:00:00+00'::timestamptz
   from public.verticais_negocio
   where vertical = 'Contrato'),
  'o gatilho atualiza atualizado_em sem depender das colunas removidas'
);

select * from finish();
rollback;
