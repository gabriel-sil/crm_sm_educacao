import assert from "node:assert/strict";
import test from "node:test";
import { seedAccounts, seedNetworks } from "../lib/data.ts";
import { buildSchoolRegistrationPayload } from "../lib/school-registration.ts";

test("cadastro da escola envia cada campo editável ao destino correto", () => {
  const account = {
    ...seedAccounts[0]!,
    addressId: "10000000-0000-4000-8000-000000000001",
    enrollmentYear: 2026,
    earlyChildhoodStudents: 10,
    elementaryOneStudents: 20,
    elementaryTwoStudents: 30,
    highSchoolStudents: 40,
    nec: "Sim" as const,
  };
  const network = {
    ...seedNetworks[0]!,
    municipalityCode: "3550308",
    complement: "Sede administrativa",
    microregion: "São Paulo",
    mesoregion: "Metropolitana",
  };

  const payload = buildSchoolRegistrationPayload(account, network);

  assert.equal(payload.endereco?.id, account.addressId);
  assert.equal(payload.endereco?.logradouro, account.street);
  assert.equal(payload.rede?.codigo_municipio, "3550308");
  assert.equal(payload.rede?.complemento, "Sede administrativa");
  assert.equal(payload.matriculas.reduce((sum, row) => sum + row.quantidade_alunos, 0), 100);
  assert.equal(payload.perfil_comercial.pontuacao_total, account.totalScore);
  assert.equal(payload.perfil_comercial.nec, true);
  assert.equal("commercialMo" in payload.escola, false);
  assert.equal("previousTerritory" in payload.escola, false);
});

test("contato e endereço completamente vazios não geram registros artificiais", () => {
  const payload = buildSchoolRegistrationPayload({
    ...seedAccounts[0]!,
    addressId: undefined,
    state: "",
    city: "",
    zipCode: "",
    street: "",
    streetNumber: "",
    neighborhood: "",
    contact: { name: "", role: "", relationshipRole: "", phone: "", email: "" },
  });

  assert.equal(payload.endereco, null);
  assert.equal(payload.contato, null);
});

test("novo cadastro não envia inteligência comercial sem campos no formulário", () => {
  const payload = buildSchoolRegistrationPayload(seedAccounts[0]!, undefined, true);

  assert.equal("pontuacao_comercial" in payload.perfil_comercial, false);
  assert.equal("pontuacao_total" in payload.perfil_comercial, false);
  assert.equal("potencial" in payload.perfil_comercial, false);
  assert.equal(payload.perfil_comercial.classificacao, "premium");
  assert.equal(payload.perfil_comercial.nec, false);
});

test("escola independente usa a rede técnica sem expor uma rede comercial", () => {
  const independentNetwork = seedNetworks.find(network => network.type === "Independente");
  assert.ok(independentNetwork);

  const payload = buildSchoolRegistrationPayload({
    ...seedAccounts[0]!,
    networkId: independentNetwork.id,
    network: independentNetwork.name,
    congregation: independentNetwork.congregation,
    networkType: independentNetwork.type,
  }, undefined, true);

  assert.equal(payload.escola.rede_ensino_id, independentNetwork.id);
  assert.equal(payload.rede, null);
});

test("rascunho preserva valores não informados e não cria relações artificiais", () => {
  const payload = buildSchoolRegistrationPayload({
    ...seedAccounts[0]!,
    classification: "Não informado",
    nec: "Não informado",
    pendingValidation: true,
    hasEnrollmentData: false,
    earlyChildhoodStudents: 0,
    elementaryOneStudents: 0,
    elementaryTwoStudents: 0,
    highSchoolStudents: 0,
    territoryId: "",
    consultantId: "",
  });

  assert.equal(payload.perfil_comercial.classificacao, null);
  assert.equal(payload.perfil_comercial.nec, null);
  assert.equal(payload.perfil_comercial.validacao_pendente, true);
  assert.deepEqual(payload.matriculas, []);
  assert.equal(payload.vinculo_comercial, null);
});
