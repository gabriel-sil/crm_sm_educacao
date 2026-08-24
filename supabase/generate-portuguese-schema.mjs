import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const supabaseDir = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(supabaseDir, "migrations");
const mapping = JSON.parse(readFileSync(join(supabaseDir, "naming-map.json"), "utf8"));
const migrationName = "202608210007_portuguese_schema.sql";

const sourceMigrationFiles = readdirSync(migrationsDir)
  .filter((name) => name.endsWith(".sql") && name < migrationName)
  .sort();
const migrationSources = sourceMigrationFiles.map((name) => ({
  name,
  text: readFileSync(join(migrationsDir, name), "utf8").replace(/\r\n/g, "\n"),
}));
const allSource = migrationSources.map(({ text }) => text).join("\n");

const fail = (message) => {
  throw new Error(`[dicionario-dados] ${message}`);
};
const identifierPattern = /^[a-z][a-z0-9_]*$/;
const qualifiedParts = (identifier) => identifier.split(".");

function parseTables() {
  const tables = [];
  const expression = /^create table\s+([a-z_]+)\.([a-z_]+)\s*\(([\s\S]*?)^\);/gim;
  for (const match of allSource.matchAll(expression)) {
    const columns = [];
    for (const line of match[3].split("\n")) {
      const column = line.match(/^\s{2}([a-z_][a-z0-9_]*)\s+/)?.[1];
      if (column && !["constraint", "primary", "unique", "exclude", "check", "foreign"].includes(column)) {
        columns.push(column);
      }
    }
    tables.push({ schema: match[1], name: match[2], qualified: `${match[1]}.${match[2]}`, columns });
  }
  return tables;
}

const tables = parseTables();
if (tables.length !== 67) fail(`esperadas 67 tabelas, encontradas ${tables.length}`);
for (const table of tables) {
  if (!mapping.tables[table.qualified]) fail(`tabela sem tradução: ${table.qualified}`);
  const outputs = new Set();
  for (const column of table.columns) {
    const translated = mapping.columns[column];
    if (!translated) fail(`coluna sem tradução: ${table.qualified}.${column}`);
    if (outputs.has(translated)) fail(`colisão de coluna em ${table.qualified}: ${translated}`);
    outputs.add(translated);
  }
}

const translatedIdentifiers = [
  ...Object.values(mapping.schemas),
  ...Object.values(mapping.tables).flatMap(qualifiedParts),
  ...Object.values(mapping.columns),
  ...Object.values(mapping.views).flatMap(qualifiedParts),
  ...Object.values(mapping.viewColumns),
  ...Object.values(mapping.functions).flatMap(qualifiedParts),
];
for (const identifier of translatedIdentifiers) {
  if (["public", "private", "auditoria", "integracao"].includes(identifier)) continue;
  if (!identifierPattern.test(identifier)) fail(`identificador inválido: ${identifier}`);
  if (identifier.length > 63) fail(`identificador com mais de 63 caracteres: ${identifier}`);
}

function unqualifiedMap(sourceMap) {
  return Object.fromEntries(Object.entries(sourceMap).map(([before, after]) => [
    before.includes(".") ? before.split(".").at(-1) : before,
    after.includes(".") ? after.split(".").at(-1) : after,
  ]));
}

const sqlIdentifiers = {
  ...mapping.schemas,
  ...unqualifiedMap(mapping.tables),
  ...mapping.columns,
  ...unqualifiedMap(mapping.views),
  ...unqualifiedMap(mapping.functions),
};
const viewIdentifiers = { ...sqlIdentifiers, ...mapping.viewColumns };

function transformSql(source, replacements) {
  let result = "";
  let index = 0;
  let inString = false;
  while (index < source.length) {
    const character = source[index];
    if (character === "'") {
      result += character;
      if (inString && source[index + 1] === "'") {
        result += source[index + 1];
        index += 2;
        continue;
      }
      inString = !inString;
      index += 1;
      continue;
    }
    if (!inString && /[A-Za-z_]/.test(character)) {
      let end = index + 1;
      while (end < source.length && /[A-Za-z0-9_]/.test(source[end])) end += 1;
      const token = source.slice(index, end);
      result += replacements[token] ?? token;
      index = end;
      continue;
    }
    result += character;
    index += 1;
  }
  return result;
}

function latestFunctionDefinitions() {
  const definitions = new Map();
  const expression = /^create or replace function\s+([a-z_]+\.[a-z_]+)\s*\([\s\S]*?^\$\$;/gim;
  for (const { text } of migrationSources) {
    for (const match of text.matchAll(expression)) definitions.set(match[1], match[0]);
  }
  return definitions;
}

function viewDefinitions() {
  const workflow = migrationSources.find(({ name }) => name.includes("workflows_views"))?.text;
  if (!workflow) fail("migration de workflows/views não encontrada");
  const definitions = new Map();
  const expression = /^create or replace view\s+(public\.[a-z0-9_]+)[\s\S]*?(?=^create or replace (?:view|function)|^revoke all on function)/gim;
  for (const match of workflow.matchAll(expression)) definitions.set(match[1], match[0].trim());
  return definitions;
}

const functions = latestFunctionDefinitions();
for (const functionName of Object.keys(mapping.functions)) {
  if (!functions.has(functionName)) fail(`definição de função não encontrada: ${functionName}`);
  if (!(functionName in mapping.functionSignatures)) fail(`assinatura ausente: ${functionName}`);
}
const views = viewDefinitions();
for (const viewName of Object.keys(mapping.views)) {
  if (!views.has(viewName)) fail(`definição de view não encontrada: ${viewName}`);
}

const sql = [];
sql.push("begin;", "", "-- Views não armazenam dados e são recriadas depois dos renomes.");
for (const viewName of [...Object.keys(mapping.views)].reverse()) sql.push(`drop view if exists ${viewName};`);

sql.push("", "-- Schemas privados.");
for (const [before, after] of Object.entries(mapping.schemas)) sql.push(`alter schema ${before} rename to ${after};`);

sql.push("", "-- Tabelas: ALTER RENAME preserva OIDs, dados, FKs e UUIDs.");
for (const [before, after] of Object.entries(mapping.tables)) {
  const [beforeSchema, beforeTable] = qualifiedParts(before);
  const [afterSchema, afterTable] = qualifiedParts(after);
  const currentSchema = mapping.schemas[beforeSchema] ?? beforeSchema;
  if (currentSchema !== afterSchema) fail(`mudança física de schema não suportada para ${before}`);
  sql.push(`alter table ${currentSchema}.${beforeTable} rename to ${afterTable};`);
}

sql.push("", "-- Colunas.");
for (const table of tables) {
  const translatedTable = mapping.tables[table.qualified];
  for (const column of table.columns) {
    const translated = mapping.columns[column];
    if (translated !== column) sql.push(`alter table ${translatedTable} rename column ${column} to ${translated};`);
  }
}

sql.push("", "-- Funções são renomeadas sem trocar seus OIDs; políticas e gatilhos mantêm as dependências.");
for (const [before, after] of Object.entries(mapping.functions)) {
  const [beforeSchema, beforeFunction] = qualifiedParts(before);
  const [, afterFunction] = qualifiedParts(after);
  const currentSchema = mapping.schemas[beforeSchema] ?? beforeSchema;
  sql.push(`alter function ${currentSchema}.${beforeFunction}(${mapping.functionSignatures[before]}) rename to ${afterFunction};`);
}

sql.push("", "-- Corpos recompilados com os novos identificadores; códigos e chaves JSON permanecem estáveis.");
for (const [before] of Object.entries(mapping.functions)) {
  let definition = transformSql(functions.get(before), sqlIdentifiers);
  for (const [columnBefore, columnAfter] of Object.entries(mapping.columns)) {
    definition = definition.replaceAll(`- '${columnBefore}'`, `- '${columnAfter}'`);
  }
  definition = definition.replace(
    "Mudanças de etapa devem usar transition_opportunity()",
    "Mudanças de etapa devem usar transicionar_oportunidade()",
  );
  sql.push(definition, "");
}

sql.push("-- Views em português, inclusive as colunas expostas pela API.");
for (const [before] of Object.entries(mapping.views)) {
  let definition = transformSql(views.get(before), viewIdentifiers);
  for (const [columnBefore, columnAfter] of Object.entries(mapping.columns)) {
    definition = definition.replaceAll(`- '${columnBefore}'`, `- '${columnAfter}'`);
  }
  sql.push(definition.endsWith(";") ? definition : definition + ";", "");
}

sql.push(`-- Nomes internos também ficam legíveis. Um sufixo curto evita colisões.
do $$
declare
  item record;
  colunas text;
  base_nome text;
  novo_nome text;
begin
  for item in
    select c.oid, c.conname, c.contype, n.nspname as schema_nome, t.relname as tabela_nome,
           c.conrelid, c.conkey
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname in ('public', 'auditoria', 'integracao')
    order by n.nspname, t.relname, c.conname
  loop
    select string_agg(a.attname, '_' order by chave.ordinalidade)
      into colunas
    from unnest(item.conkey) with ordinality as chave(numero_atributo, ordinalidade)
    join pg_attribute a on a.attrelid = item.conrelid and a.attnum = chave.numero_atributo;

    base_nome := case item.contype
      when 'p' then 'chave_primaria_' || item.tabela_nome
      when 'f' then 'chave_estrangeira_' || item.tabela_nome || '_' || coalesce(colunas, 'referencia')
      when 'u' then 'chave_unica_' || item.tabela_nome || '_' || coalesce(colunas, 'campos')
      when 'c' then 'validacao_' || item.tabela_nome || '_' || coalesce(colunas, 'regra') || '_' || left(md5(item.conname), 6)
      when 'x' then 'sem_sobreposicao_' || item.tabela_nome || '_' || coalesce(colunas, 'vigencia')
      else 'restricao_' || item.tabela_nome || '_' || left(md5(item.conname), 6)
    end;
    novo_nome := case when length(base_nome) <= 63 then base_nome
      else left(base_nome, 56) || '_' || left(md5(base_nome), 6) end;
    if item.conname <> novo_nome then
      execute format('alter table %I.%I rename constraint %I to %I',
        item.schema_nome, item.tabela_nome, item.conname, novo_nome);
    end if;
  end loop;

  for item in
    select i.indexrelid, indice.relname as indice_nome, n.nspname as schema_nome,
           tabela.relname as tabela_nome, i.indrelid, i.indkey, i.indisunique
    from pg_index i
    join pg_class indice on indice.oid = i.indexrelid
    join pg_class tabela on tabela.oid = i.indrelid
    join pg_namespace n on n.oid = tabela.relnamespace
    left join pg_constraint c on c.conindid = i.indexrelid
    where n.nspname in ('public', 'auditoria', 'integracao') and c.oid is null
    order by n.nspname, tabela.relname, indice.relname
  loop
    select string_agg(a.attname, '_' order by chave.ordinalidade)
      into colunas
    from unnest(item.indkey::smallint[]) with ordinality as chave(numero_atributo, ordinalidade)
    join pg_attribute a on a.attrelid = item.indrelid and a.attnum = chave.numero_atributo
    where chave.numero_atributo > 0;
    base_nome := case when item.indisunique then 'indice_unico_' else 'indice_' end
      || item.tabela_nome || '_' || coalesce(colunas, 'expressao') || '_' || left(md5(item.indice_nome), 6);
    novo_nome := case when length(base_nome) <= 63 then base_nome
      else left(base_nome, 56) || '_' || left(md5(base_nome), 6) end;
    if item.indice_nome <> novo_nome then
      execute format('alter index %I.%I rename to %I', item.schema_nome, item.indice_nome, novo_nome);
    end if;
  end loop;

  for item in
    select p.polname, p.polcmd, n.nspname as schema_nome, t.relname as tabela_nome
    from pg_policy p
    join pg_class t on t.oid = p.polrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
    order by t.relname, p.polname
  loop
    base_nome := 'politica_' || item.tabela_nome || '_' || case item.polcmd
      when 'r' then 'leitura' when 'a' then 'insercao' when 'w' then 'atualizacao'
      when 'd' then 'exclusao' else 'todas' end || '_' || left(md5(item.polname), 6);
    novo_nome := case when length(base_nome) <= 63 then base_nome
      else left(base_nome, 56) || '_' || left(md5(base_nome), 6) end;
    if item.polname <> novo_nome then
      execute format('alter policy %I on %I.%I rename to %I',
        item.polname, item.schema_nome, item.tabela_nome, novo_nome);
    end if;
  end loop;

  for item in
    select t.tgname, n.nspname as schema_nome, tabela.relname as tabela_nome,
           funcao.proname as funcao_nome
    from pg_trigger t
    join pg_class tabela on tabela.oid = t.tgrelid
    join pg_namespace n on n.oid = tabela.relnamespace
    join pg_proc funcao on funcao.oid = t.tgfoid
    where not t.tgisinternal and n.nspname in ('public', 'auditoria', 'integracao')
    order by n.nspname, tabela.relname, t.tgname
  loop
    base_nome := 'gatilho_' || item.tabela_nome || '_' || case item.funcao_nome
      when 'atualizar_registro' then 'atualizar_metadados'
      when 'registrar_alteracao' then 'auditoria'
      when 'impedir_exclusao_comercial' then 'impedir_exclusao'
      when 'impedir_alteracao' then 'impedir_alteracao'
      when 'validar_vinculo_organizacional_escola' then 'validar_vinculo'
      when 'proteger_alteracao_etapa_oportunidade' then 'proteger_etapa'
      else item.funcao_nome end;
    novo_nome := case when length(base_nome) <= 63 then base_nome
      else left(base_nome, 56) || '_' || left(md5(base_nome), 6) end;
    if item.tgname <> novo_nome then
      execute format('alter trigger %I on %I.%I rename to %I',
        item.tgname, item.schema_nome, item.tabela_nome, novo_nome);
    end if;
  end loop;
end;
$$;

revoke all on schema auditoria, integracao from public, anon, authenticated;
grant usage on schema auditoria, integracao to service_role;
grant all on all tables in schema auditoria, integracao to service_role;
grant usage, select on all sequences in schema auditoria, integracao to service_role;

grant select on public.v_cartoes_funil, public.v_visao_360_escolas,
  public.v_produtos_oportunidades, public.v_detalhes_oportunidades,
  public.v_fila_aprovacoes to authenticated;

commit;`);

writeFileSync(join(migrationsDir, migrationName), sql.join("\n") + "\n");

const dictionary = [
  "# Dicionário de dados — schema em português",
  "",
  "> Fonte de verdade: `supabase/naming-map.json`. O arquivo é validado antes da geração da migration.",
  "",
  "Padrão: português sem acentos, `snake_case`, tabelas no plural, `id` para PK e `<entidade>_id` para FKs.",
  "",
  "## Tabelas e colunas",
  "",
];
for (const table of tables) {
  const translatedTable = mapping.tables[table.qualified];
  dictionary.push(`### \`${translatedTable}\``, "", `Anterior: \`${table.qualified}\``, "", "| Coluna anterior | Coluna atual |", "|---|---|");
  for (const column of table.columns) dictionary.push(`| \`${column}\` | \`${mapping.columns[column]}\` |`);
  dictionary.push("");
}
dictionary.push("## Views", "", "| Anterior | Atual |", "|---|---|");
for (const [before, after] of Object.entries(mapping.views)) dictionary.push(`| \`${before}\` | \`${after}\` |`);
dictionary.push("", "## Funções", "", "| Anterior | Atual |", "|---|---|");
for (const [before, after] of Object.entries(mapping.functions)) dictionary.push(`| \`${before}\` | \`${after}\` |`);
dictionary.push("");
writeFileSync(join(supabaseDir, "DICIONARIO_DADOS.md"), dictionary.join("\n"));

const seedPath = join(supabaseDir, "seed.sql");
const seedSource = readFileSync(seedPath, "utf8").replace(/\r\n/g, "\n");
const firstApplicationInsert = seedSource.indexOf("insert into public.profiles");
if (firstApplicationInsert >= 0) {
  const authSeed = seedSource.slice(0, firstApplicationInsert);
  const applicationSeed = transformSql(seedSource.slice(firstApplicationInsert), sqlIdentifiers);
  writeFileSync(seedPath, authSeed + applicationSeed);
}

const testsPath = join(supabaseDir, "tests", "database.sql");
let databaseTests = transformSql(readFileSync(testsPath, "utf8").replace(/\r\n/g, "\n"), sqlIdentifiers);
for (const [before, after] of Object.entries({
  ...mapping.schemas,
  ...unqualifiedMap(mapping.tables),
  ...unqualifiedMap(mapping.views),
  ...unqualifiedMap(mapping.functions),
})) {
  databaseTests = databaseTests.replaceAll(`'${before}'`, `'${after}'`);
}
for (const [before, after] of Object.entries(mapping.tables)) {
  databaseTests = databaseTests.replaceAll(`'${before}'`, `'${after}'`);
}
databaseTests = databaseTests.replace(
  "Physical deletion is disabled for commercial table opportunities",
  "Physical deletion is disabled for commercial table oportunidades",
);
writeFileSync(testsPath, databaseTests);

const oldTablesSql = Object.keys(mapping.tables).map((qualified) => {
  const [schema, table] = qualified.split(".");
  return `('${schema}', '${table}')`;
}).join(",\n      ");
const oldColumnsSql = Object.entries(mapping.columns)
  .filter(([before, after]) => before !== after)
  .map(([before]) => `('${before}')`)
  .join(",\n      ");
const newFunctionsSql = Object.values(mapping.functions).map((qualified) => {
  const [schema, functionName] = qualified.split(".");
  return `('${schema}', '${functionName}')`;
}).join(",\n      ");
const namingTests = `begin;

create extension if not exists pgtap with schema extensions;
select plan(6);

select is(
  (select count(*) from information_schema.tables
   where table_schema in ('public', 'auditoria', 'integracao') and table_type = 'BASE TABLE'),
  67::bigint,
  'as 67 tabelas da aplicação estão presentes'
);

select is(
  (select count(*) from information_schema.schemata where schema_name in ('audit', 'integration')),
  0::bigint,
  'os schemas privados antigos não permanecem ativos'
);

select is(
  (select count(*)
   from information_schema.tables atual
   join (values
      ${oldTablesSql}
   ) antigo(schema_nome, tabela_nome)
     on antigo.schema_nome = atual.table_schema and antigo.tabela_nome = atual.table_name),
  0::bigint,
  'nenhuma tabela antiga permanece exposta'
);

select is(
  (select count(*)
   from information_schema.columns atual
   join (values
      ${oldColumnsSql}
   ) antigo(coluna_nome) on antigo.coluna_nome = atual.column_name
   where atual.table_schema in ('public', 'auditoria', 'integracao')),
  0::bigint,
  'nenhuma coluna antiga traduzível permanece ativa'
);

select is(
  (select count(*) from information_schema.views
   where table_schema = 'public' and table_name in (
     'v_cartoes_funil', 'v_visao_360_escolas', 'v_produtos_oportunidades',
     'v_detalhes_oportunidades', 'v_fila_aprovacoes'
   )),
  5::bigint,
  'as cinco views públicas usam nomes em português'
);

select is(
  (select count(*)
   from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   join (values
      ${newFunctionsSql}
   ) esperado(schema_nome, funcao_nome)
     on esperado.schema_nome = n.nspname and esperado.funcao_nome = p.proname),
  ${Object.keys(mapping.functions).length}::bigint,
  'todas as funções planejadas usam nomes em português'
);

select * from finish();
rollback;
`;
writeFileSync(join(supabaseDir, "tests", "naming.sql"), namingTests);

const databaseTypesPath = join(supabaseDir, "..", "lib", "database.types.ts");
let databaseTypes = readFileSync(databaseTypesPath, "utf8");
const typeIdentifiers = { ...sqlIdentifiers, ...mapping.viewColumns };
const escapeExpression = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
for (const [before, after] of Object.entries(typeIdentifiers)) {
  databaseTypes = databaseTypes
    .replace(new RegExp(`^(\\s*)${escapeExpression(before)}(?=\\??:)`, "gm"), `$1${after}`)
    .replaceAll(`"${before}"`, `"${after}"`);
}
writeFileSync(databaseTypesPath, databaseTypes);

console.log(`Schema, seed, testes, tipos e dicionário gerados: ${tables.length} tabelas validadas.`);
