import assert from "node:assert/strict";
import test from "node:test";
import { buildTerritoryPayload, mapTerritoryRecord, validateTerritoryInput } from "../lib/territory.ts";

const completeInput = {
  code: "  CSP-TESTE  ",
  name: "  Território de teste  ",
  regionId: "10000000-0000-4000-8000-000000000001",
  verticalId: "10000000-0000-4000-8000-000000000002",
};

test("território persiste somente os quatro campos editáveis", () => {
  assert.equal(validateTerritoryInput(completeInput), "");
  assert.deepEqual(buildTerritoryPayload(completeInput), {
    codigo: "CSP-TESTE",
    nome: "Território de teste",
    regiao_comercial_id: completeInput.regionId,
    vertical_negocio_id: completeInput.verticalId,
  });
});

test("os quatro dados obrigatórios do território são validados", () => {
  assert.equal(validateTerritoryInput({ ...completeInput, code: " " }), "Informe o código do território.");
  assert.equal(validateTerritoryInput({ ...completeInput, name: " " }), "Informe o nome do território.");
  assert.equal(validateTerritoryInput({ ...completeInput, regionId: "" }), "Selecione a região comercial.");
  assert.equal(validateTerritoryInput({ ...completeInput, verticalId: "" }), "Selecione a vertical de negócio.");
});

test("território preserva região, vertical e auditoria retornadas pelo banco", () => {
  const mapped = mapTerritoryRecord({
    id: "10000000-0000-4000-8000-000000000003",
    codigo: "CSP1",
    nome: "São Paulo Centro",
    regiao_comercial_id: "10000000-0000-4000-8000-000000000004",
    regiao_comercial: { id: "10000000-0000-4000-8000-000000000004", nome: "Sudeste" },
    vertical_negocio_id: "10000000-0000-4000-8000-000000000005",
    vertical_negocio: { id: "10000000-0000-4000-8000-000000000005", vertical: "Contrato" },
    criado_em: "2026-08-24T10:00:00Z",
    criado_por: { id: "10000000-0000-4000-8000-000000000001", nome: "Matheus Silva" },
    atualizado_em: "2026-08-24T11:00:00Z",
    atualizado_por: { id: "10000000-0000-4000-8000-000000000002", nome: "Ana Costa" },
    versao_registro: 3,
  });

  assert.deepEqual(mapped, {
    id: "10000000-0000-4000-8000-000000000003",
    code: "CSP1",
    name: "São Paulo Centro",
    regionId: "10000000-0000-4000-8000-000000000004",
    regional: "Sudeste",
    verticalId: "10000000-0000-4000-8000-000000000005",
    vertical: "Contrato",
    createdAt: "2026-08-24T10:00:00Z",
    createdBy: { id: "10000000-0000-4000-8000-000000000001", name: "Matheus Silva" },
    updatedAt: "2026-08-24T11:00:00Z",
    updatedBy: { id: "10000000-0000-4000-8000-000000000002", name: "Ana Costa" },
    recordVersion: 3,
  });
});
