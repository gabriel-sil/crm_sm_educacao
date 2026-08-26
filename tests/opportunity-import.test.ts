import assert from "node:assert/strict";
import test from "node:test";
import * as XLSX from "xlsx";
import {
  OPPORTUNITY_IMPORT_MAX_ROWS,
  mapOpportunityImportFunnel,
  mapOpportunityImportStage,
  normalizeOpportunityImportHeader,
  parseOpportunityImportWorkbook,
} from "../lib/opportunity-import.ts";

const workbook = (rows: unknown[][]) => {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Planilha1");
  return XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
};

test("normaliza acentos e converte a carteira e as oito etapas esperadas", () => {
  assert.equal(normalizeOpportunityImportHeader(" Fase do Pipélíne "), "fase do pipeline");
  assert.equal(mapOpportunityImportFunnel("Prospecção"), "prospecting");
  assert.equal(mapOpportunityImportFunnel("Base"), "base");
  assert.equal(mapOpportunityImportStage("Não iniciada"), "proposta");
  assert.equal(mapOpportunityImportStage("Diagnóstico"), "negociacao");
  assert.equal(mapOpportunityImportStage("Validação pedagógica"), "contrato");
  assert.equal(mapOpportunityImportStage("Proposta comercial"), "ganho");
  assert.equal(mapOpportunityImportStage("Negociação"), "perdido");
  assert.equal(mapOpportunityImportStage("Aguardando assinatura"), "aguardando_assinatura");
  assert.equal(mapOpportunityImportStage("Contrato assinado"), "contrato_assinado");
  assert.equal(mapOpportunityImportStage("Declinado / perdido"), "declinado_perdido");
});

test("lê XLSX e elimina somente duplicidades idênticas pela assinatura de origem", () => {
  const data = workbook([
    ["SIC", "Tipo de Carteira", "Fase do Pipeline", "Código"],
    ["SIC-1", "Prospecção", "Não iniciada", "T-1"],
    ["SIC-1", "Prospecção", "Não iniciada", "T-1"],
    ["SIC-1", "Base", "Contrato assinado", "T-1"],
  ]);
  const parsed = parseOpportunityImportWorkbook(data, data.byteLength);
  assert.deepEqual(parsed.issues, []);
  assert.equal(parsed.duplicates, 1);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0]?.tipo_carteira, "prospecting");
  assert.equal(parsed.rows[1]?.fase_pipeline, "contrato_assinado");
  assert.match(parsed.rows[0]?.chave_origem_importacao ?? "", /^xlsx-oportunidade:v1:/);
});

test("rejeita cabeçalhos inesperados e planilhas acima do limite", () => {
  const bad = workbook([["SIC", "Carteira", "Fase", "Código"], ["S", "Base", "X", "T"]]);
  assert.ok(parseOpportunityImportWorkbook(bad, bad.byteLength).issues.some(issue => issue.mensagem.includes("Cabeçalho obrigatório")));
  const rows = Array.from({ length: OPPORTUNITY_IMPORT_MAX_ROWS + 1 }, (_, index) => [`S-${index}`, "Base", "Contrato assinado", "T"]);
  const tooMany = workbook([["SIC", "Tipo de Carteira", "Fase do Pipeline", "Código"], ...rows]);
  assert.ok(parseOpportunityImportWorkbook(tooMany, tooMany.byteLength).issues.some(issue => issue.mensagem.includes("10.000")));
});
