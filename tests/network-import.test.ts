import assert from "node:assert/strict";
import test from "node:test";
import {
  NETWORK_IMPORT_MAX_BYTES, NETWORK_IMPORT_MAX_ROWS, buildNetworkImportTemplate,
  networkImportColumns, parseNetworkImportCsv,
} from "../lib/network-import.ts";

const values = (overrides: Record<string, string> = {}) => networkImportColumns.map(column => overrides[column] ?? (column === "versao_template" ? "1" : ""));

test("modelo de redes usa UTF-8 com BOM, ponto e vírgula e campos versionados", () => {
  const template = buildNetworkImportTemplate();
  assert.ok(template.startsWith("\uFEFF"));
  assert.equal(template.replace(/^\uFEFF/, "").trim(), networkImportColumns.join(";"));
});

test("parser de redes aceita CSV com aspas, separadores e múltiplas linhas", () => {
  const header = networkImportColumns.join(",");
  const row = values({ codigo_rede: "REDE,001", nome_rede: 'Rede "Modelo"', tipo_rede: "Privada", descricao: "Linha 1\nLinha 2" }).map(value => `"${value.replaceAll('"', '""')}"`).join(",");
  const parsed = parseNetworkImportCsv(`\uFEFF${header}\n${row}`);
  assert.deepEqual(parsed.issues, []);
  assert.equal(parsed.rows[0]?.codigo_rede, "REDE,001");
  assert.equal(parsed.rows[0]?.descricao, "Linha 1\nLinha 2");
});

test("parser de redes rejeita cabeçalho incompatível e versão inválida", () => {
  const headers = [...networkImportColumns.slice(1), "campo_inventado"];
  const parsed = parseNetworkImportCsv(`${headers.join(";")}\n${headers.map(() => "x").join(";")}`);
  assert.ok(parsed.issues.some(issue => issue.campo === "versao_template" && issue.mensagem.includes("ausente")));
  assert.ok(parsed.issues.some(issue => issue.campo === "campo_inventado" && issue.mensagem.includes("não reconhecido")));
  const invalidVersion = parseNetworkImportCsv(`${networkImportColumns.join(";")}\n${values({ versao_template: "2", codigo_rede: "R1", nome_rede: "Rede", tipo_rede: "Privada" }).join(";")}`);
  assert.ok(invalidVersion.issues.some(issue => issue.campo === "versao_template"));
});

test("parser de redes aplica limites de tamanho e quantidade", () => {
  assert.ok(parseNetworkImportCsv(buildNetworkImportTemplate(), NETWORK_IMPORT_MAX_BYTES + 1).issues.some(issue => issue.mensagem.includes("5 MB")));
  const row = values({ codigo_rede: "R", nome_rede: "Rede", tipo_rede: "Privada" }).join(";");
  const parsed = parseNetworkImportCsv([networkImportColumns.join(";"), ...Array.from({ length: NETWORK_IMPORT_MAX_ROWS + 1 }, () => row)].join("\n"));
  assert.ok(parsed.issues.some(issue => issue.mensagem.includes("500 redes")));
  assert.equal(parsed.rows.length, 0);
});
