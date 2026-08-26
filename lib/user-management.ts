import type { AccessRole, BusinessVertical, CommercialRegion, Consultant, UserProfileStatus, UserProfileSummary } from "./data";

export type ManagedUserInput = {
  id?: string;
  name: string;
  email: string;
  password?: string;
  passwordConfirmation?: string;
  phone: string;
  avatarUrl: string;
  employeeCode: string;
  jobTitle: string;
  accessRoleCode: string;
  managerId: string;
  directorId: string;
  territoryId: string;
  status: UserProfileStatus;
};

export type AccessRoleInput = { originalCode?: string; code: string; name: string; rank: number; description: string };
export type BusinessVerticalInput = { id?: string; name: string };
export type CommercialRegionInput = { id?: string; name: string };

const object = (value: unknown): Record<string, any> => value && typeof value === "object" ? value as Record<string, any> : {};
const statusFromDb = (value: unknown): UserProfileStatus => value === "leave" ? "Afastado" : value === "inactive" ? "Inativo" : "Ativo";
const statusToDb = (value: UserProfileStatus) => value === "Afastado" ? "leave" : value === "Inativo" ? "inactive" : "active";
const actor = (value: unknown) => {
  const row = object(value);
  return Object.keys(row).length ? { id: row.id ?? null, name: row.nome ?? null } : null;
};

export function mapManagedUser(value: unknown): UserProfileSummary {
  const row = object(value);
  const role = object(row.papel_acesso);
  const territory = object(row.territorio);
  const region = object(territory.regiao);
  const vertical = object(territory.vertical);
  const manager = object(row.gerente);
  const director = object(row.diretor);
  const login = object(row.login);
  const status = statusFromDb(row.situacao_comercial);
  return {
    id: String(row.id ?? ""),
    name: String(row.nome_completo ?? ""),
    email: String(login.email ?? row.email_corporativo ?? ""),
    phone: String(row.telefone ?? ""),
    active: Boolean(row.ativo),
    status,
    avatarUrl: String(row.url_avatar ?? ""),
    accessRoleCode: String(row.codigo_papel_acesso ?? ""),
    accessRoleName: String(role.nome ?? ""),
    employeeCode: String(row.matricula_funcional ?? ""),
    jobTitle: String(row.cargo ?? ""),
    managerId: String(row.gerente_id ?? ""),
    managerName: String(manager.nome ?? ""),
    directorId: String(row.diretor_id ?? ""),
    directorName: String(director.nome ?? ""),
    territoryId: String(row.territorio_comercial_id ?? ""),
    territoryCode: String(territory.codigo ?? ""),
    territoryName: String(territory.nome ?? ""),
    regional: String(region.nome ?? ""),
    vertical: String(vertical.nome ?? ""),
    archivedAt: row.arquivado_comercial_em ?? null,
    createdAt: row.criado_em ?? null,
    createdBy: actor(row.criado_por),
    updatedAt: row.atualizado_em ?? null,
    updatedBy: actor(row.atualizado_por),
    recordVersion: row.versao_registro == null ? null : Number(row.versao_registro),
    emailConfirmedAt: login.email_confirmado_em ?? null,
    lastSignInAt: login.ultimo_acesso_em ?? null,
    blockedUntil: login.bloqueado_ate ?? null,
    authCreatedAt: login.criado_em ?? null,
    authUpdatedAt: login.atualizado_em ?? null,
    legacyConsultantId: row.consultor_legado_id ?? undefined,
  };
}

export function managedUserToConsultant(user: UserProfileSummary): Consultant | null {
  if (!user.employeeCode) return null;
  return {
    id: user.legacyConsultantId ?? user.id,
    profileId: user.id,
    legacyConsultantId: user.legacyConsultantId,
    employeeCode: user.employeeCode,
    accessRoleCode: user.accessRoleCode,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.jobTitle,
    managerId: user.managerId,
    manager: user.managerName,
    directorId: user.directorId,
    director: user.directorName,
    regional: user.regional,
    territoryId: user.territoryId,
    vertical: user.vertical,
    status: user.status,
  };
}

export function validateManagedUser(input: ManagedUserInput): string {
  if (!input.name.trim()) return "Informe o nome completo.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.email.trim())) return "Informe um e-mail válido.";
  if (!input.accessRoleCode) return "Selecione o papel de acesso.";
  if ((input.accessRoleCode === "consultant" || input.accessRoleCode === "regional_manager") && !input.territoryId) return "Consultor e Gerente Regional precisam ter um território.";
  if (!input.id && !input.password) return "Informe a senha inicial.";
  if (input.password && input.password.length < 8) return "A senha deve ter no mínimo oito caracteres.";
  if (input.password !== input.passwordConfirmation) return "A confirmação da senha não confere.";
  if (input.id && (input.managerId === input.id || input.directorId === input.id)) return "O usuário não pode ser seu próprio gestor ou diretor.";
  return "";
}

export function buildManagedUserRequest(input: ManagedUserInput) {
  return {
    acao: "salvar_usuario" as const,
    usuario: {
      id: input.id || undefined,
      nome_completo: input.name.trim(),
      email_corporativo: input.email.trim().toLowerCase(),
      telefone: input.phone.trim() || null,
      url_avatar: input.avatarUrl.trim() || null,
      matricula_funcional: input.employeeCode.trim() || null,
      cargo: input.jobTitle.trim() || null,
      codigo_papel_acesso: input.accessRoleCode,
      gerente_id: input.managerId || null,
      diretor_id: input.directorId || null,
      territorio_comercial_id: input.territoryId || null,
      situacao_comercial: statusToDb(input.status),
    },
    ...(input.password ? { senha: input.password } : {}),
  };
}

export const mapAccessRole = (value: unknown): AccessRole => {
  const row = object(value);
  return { code: String(row.codigo ?? ""), name: String(row.nome ?? ""), rank: Number(row.nivel_hierarquia ?? 0), description: row.descricao ?? "", createdAt: row.criado_em ?? null };
};
export const mapBusinessVertical = (value: unknown): BusinessVertical => {
  const row = object(value);
  return { id: String(row.id ?? ""), name: String(row.vertical ?? ""), createdAt: row.criado_em ?? null, updatedAt: row.atualizado_em ?? null };
};
export const mapCommercialRegion = (value: unknown): CommercialRegion => {
  const row = object(value);
  return { id: String(row.id ?? ""), name: String(row.nome ?? ""), code: row.codigo ?? "", status: row.situacao === "inactive" ? "Inativo" : "Ativo", createdAt: row.criado_em ?? null, createdBy: actor(row.criado_por), updatedAt: row.atualizado_em ?? null, updatedBy: actor(row.atualizado_por), recordVersion: row.versao_registro == null ? null : Number(row.versao_registro) };
};

export const buildAccessRolePayload = (input: AccessRoleInput) => ({ codigo_original: input.originalCode || null, codigo: input.code.trim().toLowerCase(), nome: input.name.trim(), nivel_hierarquia: Number(input.rank), descricao: input.description.trim() || null });
export const buildBusinessVerticalPayload = (input: BusinessVerticalInput) => ({ id: input.id || null, vertical: input.name.trim() });
export const buildCommercialRegionPayload = (input: CommercialRegionInput) => ({ id: input.id || null, nome: input.name.trim() });
