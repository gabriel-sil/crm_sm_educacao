import type { Account } from "./data";

export type SchoolColumnKey =
  | "school" | "schoolId" | "cnpj" | "codes" | "segment" | "classification" | "nec"
  | "network" | "congregation" | "location" | "totalStudents" | "commercialScore" | "totalScore"
  | "potential" | "strategy" | "pendingValidation" | "consultant" | "territory" | "vertical" | "opportunities" | "pipeline"
  | "status" | "updatedAt" | "networkType" | "studentRange" | "enrollmentYear"
  | "earlyChildhoodStudents" | "elementaryOneStudents" | "elementaryTwoStudents" | "highSchoolStudents"
  | "healthScore" | "manager" | "portfolioType" | "isKeyAccount" | "website" | "createdAt";

export type SchoolColumn = {
  key: SchoolColumnKey;
  label: string;
  width: number;
  defaultVisible: boolean;
  numeric?: boolean;
};

export const SCHOOL_COLUMNS: readonly SchoolColumn[] = [
  { key: "school", label: "Escola", width: 250, defaultVisible: true },
  { key: "schoolId", label: "Código", width: 118, defaultVisible: true },
  { key: "cnpj", label: "CNPJ", width: 138, defaultVisible: true },
  { key: "codes", label: "SIC / MEC", width: 140, defaultVisible: true },
  { key: "segment", label: "Segmento educacional", width: 190, defaultVisible: true },
  { key: "classification", label: "Classificação", width: 130, defaultVisible: true },
  { key: "nec", label: "NEC", width: 66, defaultVisible: true },
  { key: "network", label: "Rede", width: 155, defaultVisible: true },
  { key: "congregation", label: "Congregação", width: 175, defaultVisible: true },
  { key: "location", label: "Cidade / UF", width: 145, defaultVisible: true },
  { key: "totalStudents", label: "Total de alunos", width: 135, defaultVisible: true, numeric: true },
  { key: "commercialScore", label: "Score comercial", width: 145, defaultVisible: true, numeric: true },
  { key: "totalScore", label: "Score total", width: 110, defaultVisible: true, numeric: true },
  { key: "potential", label: "Potencial", width: 120, defaultVisible: true },
  { key: "strategy", label: "Estratégia", width: 180, defaultVisible: true },
  { key: "pendingValidation", label: "Validação", width: 165, defaultVisible: true },
  { key: "consultant", label: "Consultor", width: 155, defaultVisible: true },
  { key: "territory", label: "Território", width: 105, defaultVisible: true },
  { key: "vertical", label: "Vertical", width: 145, defaultVisible: true },
  { key: "opportunities", label: "Oportunidades", width: 125, defaultVisible: true, numeric: true },
  { key: "pipeline", label: "Pipeline", width: 125, defaultVisible: true, numeric: true },
  { key: "status", label: "Status", width: 145, defaultVisible: true },
  { key: "updatedAt", label: "Atualizado em", width: 140, defaultVisible: true },
  { key: "networkType", label: "Tipo de rede", width: 135, defaultVisible: false },
  { key: "studentRange", label: "Faixa de alunos", width: 140, defaultVisible: false },
  { key: "enrollmentYear", label: "Ano letivo", width: 105, defaultVisible: false, numeric: true },
  { key: "earlyChildhoodStudents", label: "Educação infantil", width: 150, defaultVisible: false, numeric: true },
  { key: "elementaryOneStudents", label: "Fundamental I", width: 130, defaultVisible: false, numeric: true },
  { key: "elementaryTwoStudents", label: "Fundamental II", width: 135, defaultVisible: false, numeric: true },
  { key: "highSchoolStudents", label: "Ensino médio", width: 125, defaultVisible: false, numeric: true },
  { key: "healthScore", label: "Health Score", width: 115, defaultVisible: false, numeric: true },
  { key: "manager", label: "Gestor", width: 145, defaultVisible: false },
  { key: "portfolioType", label: "Carteira", width: 105, defaultVisible: false },
  { key: "isKeyAccount", label: "Conta estratégica", width: 150, defaultVisible: false },
  { key: "website", label: "Website", width: 175, defaultVisible: false },
  { key: "createdAt", label: "Criado em", width: 140, defaultVisible: false },
] as const;

export const DEFAULT_SCHOOL_COLUMNS = SCHOOL_COLUMNS.filter(column => column.defaultVisible).map(column => column.key);

export type NumericRange = { min: string; max: string };
export type DateRange = { from: string; to: string };

export type SchoolMultiFilterKey =
  | "statuses" | "archiveStates" | "segments" | "classifications" | "nec" | "networks"
  | "congregations" | "networkTypes" | "states" | "cities" | "studentRanges" | "enrollmentYears"
  | "consultants" | "managers" | "territories" | "verticals" | "potentials" | "portfolioTypes"
  | "keyAccounts" | "strategies" | "validationStates" | "opportunityPresence";

export type SchoolNumericFilterKey =
  | "totalStudents" | "earlyChildhoodStudents" | "elementaryOneStudents" | "elementaryTwoStudents"
  | "highSchoolStudents" | "commercialScore" | "totalScore" | "healthScore" | "opportunityCount" | "pipelineValue";

export type SchoolDateFilterKey = "createdAt" | "updatedAt";

export type SchoolFilters = Record<SchoolMultiFilterKey, string[]> &
  Record<SchoolNumericFilterKey, NumericRange> &
  Record<SchoolDateFilterKey, DateRange>;

export type SchoolMetrics = { opportunityCount: number; pipelineValue: number };

const emptyNumericRange = (): NumericRange => ({ min: "", max: "" });
const emptyDateRange = (): DateRange => ({ from: "", to: "" });

export function createEmptySchoolFilters(): SchoolFilters {
  return {
    statuses: [], archiveStates: [], segments: [], classifications: [], nec: [], networks: [], congregations: [],
    networkTypes: [], states: [], cities: [], studentRanges: [], enrollmentYears: [], consultants: [], managers: [],
    territories: [], verticals: [], potentials: [], portfolioTypes: [], keyAccounts: [], strategies: [], validationStates: [], opportunityPresence: [],
    totalStudents: emptyNumericRange(), earlyChildhoodStudents: emptyNumericRange(), elementaryOneStudents: emptyNumericRange(),
    elementaryTwoStudents: emptyNumericRange(), highSchoolStudents: emptyNumericRange(), commercialScore: emptyNumericRange(),
    totalScore: emptyNumericRange(), healthScore: emptyNumericRange(), opportunityCount: emptyNumericRange(),
    pipelineValue: emptyNumericRange(), createdAt: emptyDateRange(), updatedAt: emptyDateRange(),
  };
}

export function cloneSchoolFilters(filters: SchoolFilters): SchoolFilters {
  return Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, Array.isArray(value) ? [...value] : { ...value }])) as SchoolFilters;
}

const selected = (values: string[], value: string | number | undefined) => !values.length || values.includes(String(value ?? ""));

function matchesNumericRange(value: number | undefined, range: NumericRange) {
  const minimum = range.min === "" ? undefined : Number(range.min);
  const maximum = range.max === "" ? undefined : Number(range.max);
  const normalized = Number(value ?? 0);
  return (minimum == null || !Number.isFinite(minimum) || normalized >= minimum)
    && (maximum == null || !Number.isFinite(maximum) || normalized <= maximum);
}

function matchesDateRange(value: string | undefined, range: DateRange) {
  if (!range.from && !range.to) return true;
  if (!value) return false;
  const date = value.slice(0, 10);
  return (!range.from || date >= range.from) && (!range.to || date <= range.to);
}

export function matchesSchoolFilters(account: Account, filters: SchoolFilters, metrics: SchoolMetrics) {
  const archiveState = account.archivedAt ? "Arquivada" : "Ativa";
  const presence = metrics.opportunityCount > 0 ? "Com oportunidades" : "Sem oportunidades";
  return selected(filters.statuses, account.accountStatus)
    && selected(filters.archiveStates, archiveState)
    && selected(filters.segments, account.segment)
    && selected(filters.classifications, account.classification)
    && selected(filters.nec, account.nec)
    && selected(filters.networks, account.network || "Independente")
    && selected(filters.congregations, account.congregation)
    && selected(filters.networkTypes, account.networkType)
    && selected(filters.states, account.state)
    && selected(filters.cities, account.city)
    && selected(filters.studentRanges, account.studentRange)
    && selected(filters.enrollmentYears, account.enrollmentYear)
    && selected(filters.consultants, account.consultant.name)
    && selected(filters.managers, account.manager)
    && selected(filters.territories, account.salesTerritory)
    && selected(filters.verticals, account.commercialVertical)
    && selected(filters.potentials, account.potential)
    && selected(filters.strategies, account.strategy)
    && selected(filters.validationStates, account.pendingValidation ? "Pendente de validação" : "Validada")
    && selected(filters.portfolioTypes, account.portfolioType)
    && selected(filters.keyAccounts, account.isKeyAccount)
    && selected(filters.opportunityPresence, presence)
    && matchesNumericRange(account.totalStudents, filters.totalStudents)
    && matchesNumericRange(account.earlyChildhoodStudents, filters.earlyChildhoodStudents)
    && matchesNumericRange(account.elementaryOneStudents, filters.elementaryOneStudents)
    && matchesNumericRange(account.elementaryTwoStudents, filters.elementaryTwoStudents)
    && matchesNumericRange(account.highSchoolStudents, filters.highSchoolStudents)
    && matchesNumericRange(account.commercialScore, filters.commercialScore)
    && matchesNumericRange(account.totalScore, filters.totalScore)
    && matchesNumericRange(account.healthScore, filters.healthScore)
    && matchesNumericRange(metrics.opportunityCount, filters.opportunityCount)
    && matchesNumericRange(metrics.pipelineValue, filters.pipelineValue)
    && matchesDateRange(account.createdAt, filters.createdAt)
    && matchesDateRange(account.updatedAt, filters.updatedAt);
}

export function matchesSchoolQuery(account: Account, query: string) {
  const normalized = query.trim().toLocaleLowerCase("pt-BR");
  if (!normalized) return true;
  return [account.nomeFantasia, account.razaoSocial, account.schoolName, account.schoolId, account.cnpj, account.sic,
    account.mecCode, account.network, account.congregation, account.city, account.state, account.consultant.name,
    account.salesTerritory, account.strategy, account.pendingValidation ? "Pendente de validação" : "Validada"].join(" ").toLocaleLowerCase("pt-BR").includes(normalized);
}

export function countActiveSchoolFilters(filters: SchoolFilters) {
  return Object.values(filters).reduce((total, value) => total + (Array.isArray(value)
    ? Number(value.length > 0)
    : Number(Object.values(value).some(Boolean))), 0);
}

export function uniqueSchoolValues(accounts: Account[], read: (account: Account) => string | number | undefined) {
  return [...new Set(accounts.map(read).filter(value => value !== "" && value != null).map(String))]
    .sort((left, right) => left.localeCompare(right, "pt-BR", { numeric: true }));
}
