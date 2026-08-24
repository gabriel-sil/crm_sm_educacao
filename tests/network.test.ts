import assert from "node:assert/strict";
import test from "node:test";
import { buildNetworkPayload, isTechnicalIndependentNetwork, mapNetworkRecord, validateNetworkInput } from "../lib/network.ts";

const completeInput = {
  code: "  RED-TESTE  ",
  name: "  Rede de Teste  ",
  type: "  Privada  ",
  congregation: "  Não se aplica  ",
  description: "  Rede cadastrada em teste.  ",
  observations: "  Conferir cobertura.  ",
  municipalityCode: "  3550308  ",
  complement: "  Sede  ",
  microregion: "  São Paulo  ",
  mesoregion: "  Metropolitana  ",
  status: "Ativo" as const,
};

test("rede envia todos os campos cadastrais para a API", () => {
  assert.equal(validateNetworkInput(completeInput), "");
  assert.deepEqual(buildNetworkPayload({ ...completeInput, id: "00000000-0000-4000-8000-000000000001" }), {
    id: "00000000-0000-4000-8000-000000000001",
    codigo: "RED-TESTE",
    nome: "Rede de Teste",
    tipo_rede: "Privada",
    congregacao: "Não se aplica",
    descricao: "Rede cadastrada em teste.",
    observacoes: "Conferir cobertura.",
    situacao: "active",
    codigo_municipio: "3550308",
    complemento: "Sede",
    microrregiao: "São Paulo",
    mesorregiao: "Metropolitana",
  });
});

test("campos obrigatórios e a rede técnica são reconhecidos", () => {
  assert.equal(validateNetworkInput({ ...completeInput, code: " " }), "Informe o código da rede.");
  assert.equal(validateNetworkInput({ ...completeInput, name: " " }), "Informe o nome da rede.");
  assert.equal(validateNetworkInput({ ...completeInput, type: " " }), "Informe o tipo da rede.");
  assert.equal(isTechnicalIndependentNetwork({ name: "Independente", type: "Independente" }), true);
  assert.equal(isTechnicalIndependentNetwork({ name: "Rede Independente", type: "Privada" }), false);
});

test("nova rede sempre inicia ativa e edição preserva a situação existente", () => {
  assert.equal(buildNetworkPayload({ ...completeInput, status: "Inativo" }).situacao, "active");
  assert.equal(buildNetworkPayload({ ...completeInput, id: "00000000-0000-4000-8000-000000000001", status: "Inativo" }).situacao, "inactive");
});

test("mapeia os metadados técnicos retornados pela API de redes", () => {
  const mapped = mapNetworkRecord({
    id: "00000000-0000-4000-8000-000000000001", codigo: "RED-001", nome: "Rede Exemplo", tipo_rede: "Privada", situacao: "active",
    criado_em: "2026-08-24T12:30:00.000Z", criado_por: { id: "criador", nome: "Ana Costa" },
    atualizado_em: "2026-08-24T13:30:00.000Z", atualizado_por: { id: "atualizador", nome: "Matheus Silva" },
    arquivado_em: null, versao_registro: 4,
  });
  assert.deepEqual(mapped.createdBy, { id: "criador", name: "Ana Costa" });
  assert.deepEqual(mapped.updatedBy, { id: "atualizador", name: "Matheus Silva" });
  assert.equal(mapped.recordVersion, 4);
  assert.equal(mapped.createdAt, "2026-08-24T12:30:00.000Z");
  assert.equal(mapped.status, "Ativo");
});
