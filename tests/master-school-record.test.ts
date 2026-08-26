import assert from "node:assert/strict";
import test from "node:test";
import { mapSchoolRecord } from "../lib/master-school-record.ts";

test("mapeia escola do cadastro mestre sem preencher dados reais com mocks", () => {
  const school = mapSchoolRecord({
    id: "10000000-0000-4000-8000-000000000099",
    codigo_escola: "ESC-00099",
    nome_escola: "Escola sem vínculo comercial",
    razao_social: "Escola sem vínculo comercial Ltda.",
    nome_fantasia: "Escola sem vínculo",
    segmento: "Educação Básica",
    situacao_cadastro: "included",
    organizacao: { network: { id: "network-99", nome: "Rede Exemplo", tipo_rede: "Privada" } },
    matriculas: [],
    contatos: [],
    quantidade_oportunidades: 0,
    valor_pipeline: 0,
    arquivado_em: "2026-08-24T12:00:00.000Z",
    criado_em: "2026-01-01T00:00:00.000Z",
    atualizado_em: "2026-08-24T12:00:00.000Z",
  });

  assert.equal(school.consultant.name, "Não atribuído");
  assert.equal(school.contact.name, "");
  assert.equal(school.opportunityCount, 0);
  assert.equal(school.pipelineValue, 0);
  assert.equal(school.nec, "Não informado");
  assert.equal(school.classification, "Não informado");
  assert.equal(school.hasEnrollmentData, false);
  assert.equal(school.archivedAt, "2026-08-24T12:00:00.000Z");
  assert.equal(school.cnpj, "");
  assert.notEqual(school.schoolName, "Colégio La Salle Paulista");
});

test("mapeia a identificação NEC persistida no perfil comercial", () => {
  const school = mapSchoolRecord({
    id: "10000000-0000-4000-8000-000000000100",
    nome_escola: "Escola NEC",
    situacao_cadastro: "included",
    perfil_comercial: { nec: true, estrategia: "Antecipar Renovação", validacao_pendente: true },
    matriculas: [],
    contatos: [],
  });

  assert.equal(school.nec, "Sim");
  assert.equal(school.strategy, "Antecipar Renovação");
  assert.equal(school.pendingValidation, true);
});
