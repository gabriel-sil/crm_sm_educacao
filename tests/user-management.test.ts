import assert from "node:assert/strict";
import test from "node:test";
import { buildManagedUserRequest, managedUserToConsultant, mapManagedUser, validateManagedUser } from "../lib/user-management.ts";

const baseInput = {
  name: "Maria Gestora", email: "maria@crm.edu.br", password: "senha-segura", passwordConfirmation: "senha-segura",
  phone: "11999990000", avatarUrl: "", employeeCode: "", jobTitle: "Gestora", accessRoleCode: "admin",
  managerId: "", directorId: "", territoryId: "", status: "Ativo" as const,
};

test("mapeia perfil completo e preserva metadados do login", () => {
  const user = mapManagedUser({ id: "usr-1", nome_completo: "Maria Gestora", email_corporativo: "maria@crm.edu.br", ativo: true, situacao_comercial: "leave", codigo_papel_acesso: "admin", papel_acesso: { nome: "Administrador" }, territorio: { codigo: "CSP1", nome: "São Paulo", regiao: { nome: "Sudeste" }, vertical: { nome: "Contrato" } }, login: { email_confirmado_em: "2026-08-24T10:00:00Z", ultimo_acesso_em: "2026-08-24T11:00:00Z" }, versao_registro: 4 });
  assert.equal(user.status, "Afastado");
  assert.equal(user.accessRoleName, "Administrador");
  assert.equal(user.territoryCode, "CSP1");
  assert.equal(user.recordVersion, 4);
  assert.equal(user.lastSignInAt, "2026-08-24T11:00:00Z");
});

test("usuário sem matrícula não vira consultor", () => {
  const user = mapManagedUser({ id: "usr-1", nome_completo: "Maria Gestora", email_corporativo: "maria@crm.edu.br", ativo: true, situacao_comercial: "active" });
  assert.equal(managedUserToConsultant(user), null);
});

test("payload nunca inclui confirmação nem senha dentro do perfil", () => {
  const request = buildManagedUserRequest(baseInput);
  assert.equal(request.senha, "senha-segura");
  assert.equal("passwordConfirmation" in request.usuario, false);
  assert.equal("senha" in request.usuario, false);
  assert.equal(request.usuario.situacao_comercial, "active");
});

test("valida senha mínima, confirmação e papel obrigatório", () => {
  assert.match(validateManagedUser({ ...baseInput, password: "curta", passwordConfirmation: "curta" }), /oito caracteres/i);
  assert.match(validateManagedUser({ ...baseInput, passwordConfirmation: "diferente" }), /confirmação/i);
  assert.match(validateManagedUser({ ...baseInput, accessRoleCode: "" }), /papel/i);
  assert.equal(validateManagedUser(baseInput), "");
});

test("consultor e gerente regional exigem território, sem restringir diretoria", () => {
  assert.match(validateManagedUser({ ...baseInput, accessRoleCode: "consultant" }), /território/i);
  assert.match(validateManagedUser({ ...baseInput, accessRoleCode: "regional_manager" }), /território/i);
  assert.equal(validateManagedUser({ ...baseInput, accessRoleCode: "director" }), "");
  assert.equal(validateManagedUser({ ...baseInput, accessRoleCode: "consultant", territoryId: "territorio-1" }), "");
});
