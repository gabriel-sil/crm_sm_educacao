import assert from "node:assert/strict";
import test from "node:test";
import {
  SCHOOL_IMPORT_MAX_BYTES,
  SCHOOL_IMPORT_MAX_ROWS,
  buildSchoolImportTemplate,
  attachSchoolImportOrigin,
  parseSchoolImportCsv,
  schoolImportColumns,
  schoolImportFileHash,
} from "../lib/school-import.ts";

const values = (overrides: Record<string, string> = {}) => schoolImportColumns.map(column => overrides[column] ?? (column === "versao_template" ? "1" : ""));

test("modelo usa UTF-8 com BOM, ponto e vírgula e todos os campos versionados", () => {
  const template = buildSchoolImportTemplate();
  assert.ok(template.startsWith("\uFEFF"));
  assert.equal(template.replace(/^\uFEFF/, "").trim(), schoolImportColumns.join(";"));
  assert.equal(schoolImportColumns.at(-1), "estrategia");
});

test("parser mantém compatibilidade com estratégia na posição antiga", () => {
  const legacyColumns: string[] = schoolImportColumns.filter(column => column !== "estrategia");
  legacyColumns.splice(legacyColumns.indexOf("classe_matriz") + 1, 0, "estrategia");
  const row = legacyColumns.map(column => column === "versao_template" ? "1" : column === "estrategia" ? "Conquistar" : "");
  const parsed = parseSchoolImportCsv(`${legacyColumns.join(";")}\n${row.join(";")}`);
  assert.deepEqual(parsed.issues, []);
  assert.equal(parsed.rows[0]?.estrategia, "Conquistar");
});

test("parser aceita BOM, separador ponto e vírgula, aspas e linhas vazias", () => {
  const header = schoolImportColumns.join(";");
  const row = values({ nome_escola: 'Colégio "São José"', razao_social: "Razão; Social", nome_fantasia: "São José", cnpj: "12.345.678/0001-90" })
    .map(value => `"${value.replaceAll('"', '""')}"`).join(";");
  const parsed = parseSchoolImportCsv(`\uFEFF${header}\r\n${row}\r\n\r\n`);
  assert.deepEqual(parsed.issues, []);
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0]?.razao_social, "Razão; Social");
  assert.equal(parsed.rows[0]?.nome_escola, 'Colégio "São José"');
});

test("parser também aceita CSV separado por vírgula e campo multilinha", () => {
  const header = schoolImportColumns.join(",");
  const row = values({ nome_escola: "Escola, Modelo", razao_social: "Linha 1\nLinha 2", nome_fantasia: "Modelo", codigo_sic: "SIC-1" })
    .map(value => `"${value.replaceAll('"', '""')}"`).join(",");
  const parsed = parseSchoolImportCsv(`${header}\n${row}`);
  assert.deepEqual(parsed.issues, []);
  assert.equal(parsed.rows[0]?.nome_escola, "Escola, Modelo");
  assert.equal(parsed.rows[0]?.razao_social, "Linha 1\nLinha 2");
});

test("parser rejeita modelo incompatível e cabeçalhos desconhecidos", () => {
  const headers = [...schoolImportColumns.slice(1), "campo_inventado"];
  const parsed = parseSchoolImportCsv(`${headers.join(";")}\n${headers.map(() => "x").join(";")}`);
  assert.ok(parsed.issues.some(issue => issue.campo === "versao_template" && issue.mensagem.includes("ausente")));
  assert.ok(parsed.issues.some(issue => issue.campo === "campo_inventado" && issue.mensagem.includes("não reconhecido")));
  assert.equal(parsed.rows.length, 0);
});

test("parser aplica limites de tamanho e quantidade", () => {
  const tooLarge = parseSchoolImportCsv(buildSchoolImportTemplate(), SCHOOL_IMPORT_MAX_BYTES + 1);
  assert.ok(tooLarge.issues.some(issue => issue.mensagem.includes("5 MB")));

  const header = schoolImportColumns.join(";");
  const row = values({ nome_escola: "Escola", codigo_sic: "SIC" }).join(";");
  const tooMany = parseSchoolImportCsv([header, ...Array.from({ length: SCHOOL_IMPORT_MAX_ROWS + 1 }, () => row)].join("\n"));
  assert.ok(tooMany.issues.some(issue => issue.mensagem.includes("500 escolas")));
  assert.equal(tooMany.rows.length, 0);
});

test("gera chaves internas estáveis sem alterar o cabeçalho do modelo", async () => {
  const text = `${schoolImportColumns.join(";")}\n${values({ nome_escola: "Escola" }).join(";")}`;
  const parsed = parseSchoolImportCsv(text);
  const hash = await schoolImportFileHash(text);
  const first = attachSchoolImportOrigin(parsed.rows, hash);
  const repeated = attachSchoolImportOrigin(parsed.rows, await schoolImportFileHash(text));
  assert.equal(first[0]?.chave_origem_importacao, repeated[0]?.chave_origem_importacao);
  assert.match(first[0]?.chave_origem_importacao ?? "", /^[a-f0-9]{64}:2$/);
  assert.equal(schoolImportColumns.includes("chave_origem_importacao" as never), false);
});
