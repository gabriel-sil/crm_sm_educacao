import assert from "node:assert/strict";
import test from "node:test";
import { mapSchoolContactRecord } from "../lib/school-contact.ts";

test("mapeia cargo e papel do contato sem misturar os dois conceitos", () => {
  const contact = mapSchoolContactRecord({
    contact: {
      id: "20000000-0000-4000-8000-000000000001",
      nome_completo: "Maria Exemplo",
      cargo: "Diretora Financeira",
      telefone: "(11) 99999-0000",
      email: "maria@example.com",
    },
    relationship_role: "Decisora financeira",
    is_primary: true,
    valid_from: "2026-01-01T00:00:00.000Z",
    valid_to: null,
  });

  assert.equal(contact.id, "20000000-0000-4000-8000-000000000001");
  assert.equal(contact.role, "Diretora Financeira");
  assert.equal(contact.relationshipRole, "Decisora financeira");
  assert.equal(contact.phone, "(11) 99999-0000");
  assert.equal(contact.isPrimary, true);
  assert.equal(contact.validFrom, "2026-01-01T00:00:00.000Z");
  assert.equal(contact.validTo, null);
});
