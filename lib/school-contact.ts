import type { Account } from "./data.ts";

const object = (value: unknown): Record<string, any> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, any> : {};

export function mapSchoolContactRecord(value: unknown): Account["contact"] {
  const contactLink = object(value);
  const contact = object(contactLink.contact);
  return {
    id: contact.id ?? "",
    name: contact.nome_completo ?? "Não informado",
    role: contact.cargo ?? "",
    relationshipRole: contactLink.relationship_role ?? "",
    phone: contact.telefone ?? "",
    email: contact.email ?? "",
    isPrimary: contactLink.is_primary ?? true,
    validFrom: contactLink.valid_from ?? undefined,
    validTo: contactLink.valid_to ?? null,
  };
}
