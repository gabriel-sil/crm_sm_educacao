import type { Network } from "./data";

export type NetworkColumnKey =
  | "network" | "code" | "type" | "congregation" | "municipalityCode" | "complement"
  | "microregion" | "mesoregion" | "status" | "createdAt" | "createdBy" | "updatedAt"
  | "updatedBy" | "recordVersion" | "id" | "observations" | "archivedAt";

export type NetworkColumn = {
  key: NetworkColumnKey;
  label: string;
  width: number;
  defaultVisible: boolean;
  numeric?: boolean;
};

export const NETWORK_COLUMNS: readonly NetworkColumn[] = [
  { key: "network", label: "Rede", width: 250, defaultVisible: true },
  { key: "code", label: "Código", width: 120, defaultVisible: true },
  { key: "type", label: "Tipo", width: 130, defaultVisible: true },
  { key: "congregation", label: "Congregação", width: 165, defaultVisible: true },
  { key: "municipalityCode", label: "Cód. município", width: 155, defaultVisible: true },
  { key: "complement", label: "Complemento", width: 145, defaultVisible: true },
  { key: "microregion", label: "Microrregião", width: 145, defaultVisible: true },
  { key: "mesoregion", label: "Mesorregião", width: 145, defaultVisible: true },
  { key: "status", label: "Status", width: 105, defaultVisible: true },
  { key: "createdAt", label: "Criado em", width: 140, defaultVisible: true },
  { key: "createdBy", label: "Criado por", width: 145, defaultVisible: true },
  { key: "updatedAt", label: "Atualizado em", width: 140, defaultVisible: true },
  { key: "updatedBy", label: "Atualizado por", width: 145, defaultVisible: true },
  { key: "recordVersion", label: "Versão", width: 95, defaultVisible: true, numeric: true },
  { key: "id", label: "ID", width: 230, defaultVisible: false },
  { key: "observations", label: "Observações", width: 220, defaultVisible: false },
  { key: "archivedAt", label: "Arquivado em", width: 140, defaultVisible: false },
] as const;

export const DEFAULT_NETWORK_COLUMNS = NETWORK_COLUMNS.filter(column => column.defaultVisible).map(column => column.key);

export type NetworkMultiFilterKey =
  | "statuses" | "archiveStates" | "types" | "congregations" | "municipalityCodes" | "complements"
  | "microregions" | "mesoregions" | "descriptionPresence" | "observationPresence" | "createdBy" | "updatedBy";

export type NetworkDateFilterKey = "createdAt" | "updatedAt";
export type NetworkNumericFilterKey = "recordVersion";
export type NetworkDateRange = { from: string; to: string };
export type NetworkNumericRange = { min: string; max: string };

export type NetworkFilters = Record<NetworkMultiFilterKey, string[]> &
  Record<NetworkDateFilterKey, NetworkDateRange> &
  Record<NetworkNumericFilterKey, NetworkNumericRange>;

export function createEmptyNetworkFilters(): NetworkFilters {
  return {
    statuses: [], archiveStates: [], types: [], congregations: [], municipalityCodes: [], complements: [],
    microregions: [], mesoregions: [], descriptionPresence: [], observationPresence: [], createdBy: [], updatedBy: [],
    recordVersion: { min: "", max: "" }, createdAt: { from: "", to: "" }, updatedAt: { from: "", to: "" },
  };
}

export function cloneNetworkFilters(filters: NetworkFilters): NetworkFilters {
  return Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, Array.isArray(value) ? [...value] : { ...value }])) as NetworkFilters;
}

const actor = (value?: Network["createdBy"]) => value?.name || value?.id || "";
const selected = (values: string[], value: string | number | undefined) => !values.length || values.includes(String(value ?? ""));
const contentState = (value: string, present: string, absent: string) => value.trim() ? present : absent;

function matchesNumericRange(value: number | null | undefined, range: NetworkNumericRange) {
  const minimum = range.min === "" ? undefined : Number(range.min);
  const maximum = range.max === "" ? undefined : Number(range.max);
  const normalized = Number(value ?? 0);
  return (minimum == null || !Number.isFinite(minimum) || normalized >= minimum)
    && (maximum == null || !Number.isFinite(maximum) || normalized <= maximum);
}

function matchesDateRange(value: string | null | undefined, range: NetworkDateRange) {
  if (!range.from && !range.to) return true;
  if (!value) return false;
  const date = value.slice(0, 10);
  return (!range.from || date >= range.from) && (!range.to || date <= range.to);
}

export function matchesNetworkFilters(network: Network, filters: NetworkFilters) {
  return selected(filters.statuses, network.status)
    && selected(filters.archiveStates, network.archivedAt ? "Arquivada" : "Ativa")
    && selected(filters.types, network.type)
    && selected(filters.congregations, network.congregation)
    && selected(filters.municipalityCodes, network.municipalityCode)
    && selected(filters.complements, network.complement)
    && selected(filters.microregions, network.microregion)
    && selected(filters.mesoregions, network.mesoregion)
    && selected(filters.descriptionPresence, contentState(network.description, "Com descrição", "Sem descrição"))
    && selected(filters.observationPresence, contentState(network.observations, "Com observações", "Sem observações"))
    && selected(filters.createdBy, actor(network.createdBy))
    && selected(filters.updatedBy, actor(network.updatedBy))
    && matchesNumericRange(network.recordVersion, filters.recordVersion)
    && matchesDateRange(network.createdAt, filters.createdAt)
    && matchesDateRange(network.updatedAt, filters.updatedAt);
}

export function matchesNetworkQuery(network: Network, query: string) {
  const normalized = query.trim().toLocaleLowerCase("pt-BR");
  if (!normalized) return true;
  return [network.id, network.code, network.name, network.type, network.congregation, network.description,
    network.observations, network.municipalityCode, network.complement, network.microregion, network.mesoregion,
    network.status, actor(network.createdBy), actor(network.updatedBy), network.recordVersion]
    .join(" ").toLocaleLowerCase("pt-BR").includes(normalized);
}

export function countActiveNetworkFilters(filters: NetworkFilters) {
  return Object.values(filters).reduce((total, value) => total + (Array.isArray(value)
    ? Number(value.length > 0)
    : Number(Object.values(value).some(Boolean))), 0);
}

export function uniqueNetworkValues(networks: Network[], read: (network: Network) => string | number | undefined) {
  return [...new Set(networks.map(read).filter(value => value !== "" && value != null).map(String))]
    .sort((left, right) => left.localeCompare(right, "pt-BR", { numeric: true }));
}

export const networkActorName = actor;
