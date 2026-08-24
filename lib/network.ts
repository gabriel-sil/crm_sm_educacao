import type { Network } from "./data";

export type NetworkInput = Pick<Network, "code" | "name" | "type" | "congregation" | "description" | "observations" | "municipalityCode" | "complement" | "microregion" | "mesoregion" | "status"> & {
  id?: string;
};

export type NetworkPayload = {
  id?: string;
  codigo: string;
  nome: string;
  tipo_rede: string;
  congregacao: string;
  descricao: string;
  observacoes: string;
  situacao: "active" | "inactive";
  codigo_municipio: string;
  complemento: string;
  microrregiao: string;
  mesorregiao: string;
};

export const isTechnicalIndependentNetwork = (network: Pick<Network, "name" | "type">) =>
  network.name.trim().toLocaleLowerCase() === "independente"
  && network.type.trim().toLocaleLowerCase() === "independente";

export const mapNetworkRecord = (row: Record<string, any>): Network => ({
  id: row.id,
  code: row.codigo ?? "",
  name: row.nome ?? "",
  type: row.tipo_rede ?? "",
  congregation: row.congregacao ?? "",
  description: row.descricao ?? "",
  observations: row.observacoes ?? "",
  municipalityCode: row.codigo_municipio ?? "",
  complement: row.complemento ?? "",
  microregion: row.microrregiao ?? "",
  mesoregion: row.mesorregiao ?? "",
  status: row.situacao === "inactive" ? "Inativo" : "Ativo",
  archivedAt: row.arquivado_em ?? null,
  createdAt: row.criado_em ?? null,
  createdBy: row.criado_por ? { id: row.criado_por.id ?? null, name: row.criado_por.nome ?? null } : null,
  updatedAt: row.atualizado_em ?? null,
  updatedBy: row.atualizado_por ? { id: row.atualizado_por.id ?? null, name: row.atualizado_por.nome ?? null } : null,
  recordVersion: row.versao_registro == null ? null : Number(row.versao_registro),
});

export const validateNetworkInput = (input: NetworkInput): string => {
  if (!input.code.trim()) return "Informe o código da rede.";
  if (!input.name.trim()) return "Informe o nome da rede.";
  if (!input.type.trim()) return "Informe o tipo da rede.";
  return "";
};

export const buildNetworkPayload = (input: NetworkInput): NetworkPayload => ({
  ...(input.id ? { id: input.id } : {}),
  codigo: input.code.trim(),
  nome: input.name.trim(),
  tipo_rede: input.type.trim(),
  congregacao: input.congregation.trim(),
  descricao: input.description.trim(),
  observacoes: input.observations.trim(),
  situacao: input.id ? (input.status === "Ativo" ? "active" : "inactive") : "active",
  codigo_municipio: input.municipalityCode.trim(),
  complemento: input.complement.trim(),
  microrregiao: input.microregion.trim(),
  mesorregiao: input.mesoregion.trim(),
});
