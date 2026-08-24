import type { Territory } from "./data";

export type TerritoryInput = Pick<Territory, "code" | "name" | "regionId" | "verticalId"> & {
  id?: string;
};

export type TerritoryPayload = {
  id?: string;
  codigo: string;
  nome: string;
  regiao_comercial_id: string;
  vertical_negocio_id: string;
};

const actorFromRecord = (value: unknown): Territory["createdBy"] => {
  if (!value || typeof value !== "object") return null;
  const actor = value as Record<string, unknown>;
  return {
    id: typeof actor.id === "string" ? actor.id : null,
    name: typeof actor.nome === "string" ? actor.nome : null,
  };
};

export const mapTerritoryRecord = (row: Record<string, any>): Territory => {
  const region = row.regiao_comercial ?? row.regioes_comerciais ?? {};
  const vertical = row.vertical_negocio ?? row.verticais_negocio ?? {};
  return {
    id: row.id,
    code: row.codigo ?? "",
    name: row.nome ?? "",
    regionId: row.regiao_comercial_id ?? region.id ?? "",
    regional: region.nome ?? "",
    verticalId: row.vertical_negocio_id ?? vertical.id ?? "",
    vertical: vertical.vertical ?? "",
    createdAt: row.criado_em ?? null,
    createdBy: actorFromRecord(row.criado_por),
    updatedAt: row.atualizado_em ?? null,
    updatedBy: actorFromRecord(row.atualizado_por),
    recordVersion: row.versao_registro == null ? null : Number(row.versao_registro),
  };
};

export const validateTerritoryInput = (input: TerritoryInput): string => {
  if (!input.code.trim()) return "Informe o código do território.";
  if (!input.name.trim()) return "Informe o nome do território.";
  if (!input.regionId) return "Selecione a região comercial.";
  if (!input.verticalId) return "Selecione a vertical de negócio.";
  return "";
};

export const buildTerritoryPayload = (input: TerritoryInput): TerritoryPayload => ({
  ...(input.id ? { id: input.id } : {}),
  codigo: input.code.trim(),
  nome: input.name.trim(),
  regiao_comercial_id: input.regionId,
  vertical_negocio_id: input.verticalId,
});
