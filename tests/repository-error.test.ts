import assert from "node:assert/strict";
import test from "node:test";
import { RepositoryError, normalizeRepositoryError, repositoryErrorDiagnostic, repositoryErrorRecoveryGuidance, runRepositoryOperation } from "../lib/repository-error.ts";

test("normaliza erro do PostgREST sem perder as informações úteis", () => {
  const error = normalizeRepositoryError({
    code: "PGRST200",
    message: "Relacionamento não encontrado.",
    details: "Detalhes técnicos.",
    hint: "Atualize o cache do schema.",
  }, "consultores");

  assert.ok(error instanceof Error);
  assert.ok(error instanceof RepositoryError);
  assert.equal(error.source, "consultores");
  assert.equal(error.code, "PGRST200");
  assert.equal(error.message, "Relacionamento não encontrado.");
  assert.equal(error.details, "Detalhes técnicos.");
  assert.equal(error.hint, "Atualize o cache do schema.");
  assert.equal(
    repositoryErrorRecoveryGuidance(error, "ignorado"),
    "A estrutura de dados está sendo atualizada. Tente novamente em alguns instantes; se o problema continuar, informe a referência técnica ao suporte.",
  );
});

test("objeto vazio recebe mensagem segura e nunca vira [object Object]", () => {
  const error = normalizeRepositoryError({}, "oportunidades", "Não foi possível carregar as oportunidades.");
  assert.equal(error.message, "Não foi possível carregar as oportunidades.");
  assert.notEqual(error.message, "[object Object]");
  assert.deepEqual(repositoryErrorDiagnostic(error, "ignorado"), {
    source: "oportunidades",
    code: undefined,
    message: "Não foi possível carregar as oportunidades.",
    details: undefined,
    hint: undefined,
  });
});

test("preserva Error nativo e adiciona a origem da operação", () => {
  const original = new Error("Conexão interrompida.");
  const error = normalizeRepositoryError(original, "escolas");
  assert.equal(error.message, original.message);
  assert.equal(error.source, "escolas");
  assert.equal(error.originalError, original);
});

test("orienta perfis sem papel e perfis inativos sem expor detalhes internos", () => {
  const unassigned = normalizeRepositoryError({ code: "CRM_ACCESS_UNASSIGNED", message: "Sem papel." }, "perfil");
  const inactive = normalizeRepositoryError({ code: "CRM_ACCESS_INACTIVE", message: "Inativo." }, "perfil");
  assert.equal(repositoryErrorRecoveryGuidance(unassigned, "perfil"), "Seu usuário existe, mas ainda precisa ser configurado por um administrador antes do primeiro acesso.");
  assert.equal(repositoryErrorRecoveryGuidance(inactive, "perfil"), "O acesso deste usuário foi desativado. Procure um administrador caso precise reativá-lo.");
});

test("falha de repositório é identificada e interrompe as etapas seguintes", async () => {
  let continued = false;
  await assert.rejects(
    async () => {
      await runRepositoryOperation("parâmetros comerciais", async () => {
        throw { code: "42501", message: "Acesso negado." };
      });
      continued = true;
    },
    (error: unknown) => error instanceof RepositoryError
      && error.source === "parâmetros comerciais"
      && error.code === "42501",
  );
  assert.equal(continued, false);
});
