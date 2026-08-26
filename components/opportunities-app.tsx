"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Building2, Calendar, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Clock3, Copy, Database, FileSpreadsheet, FileText, Hash, HeartPulse, LayoutGrid, List, LogOut, Network as NetworkIcon, Package, Pencil, Plus, RefreshCw, Search, SlidersHorizontal, Sparkles, Target, Trash2, UserRound, Users, Video, X } from "lucide-react";
import { AccessRole, Account, BusinessVertical, CommercialRegion, Consultant, Network, Opportunity, OpportunityCoreRow, OpportunityFunnel, OpportunityProduct, Proposal, SCHOOL_STRATEGIES, Stage, Territory, UserProfileSummary, formatCurrency, formatDate, seedAccessRoles, seedAccounts, seedBusinessVerticals, seedCommercialRegions, seedConsultants, seedNetworks, seedOpportunities, seedProducts, seedTerritories, seedUserProfiles, stages } from "../lib/data";
import { CommercialParameters, GeneratedProposal, SimulationApproval, SimulationRecord, SimulationRole, createInitialOpportunityCoreMatrix, defaultCommercialParameters, normalizeOpportunityCoreRows, sanitizeCommercialParameters, synchronizeOpportunityCoreMatrix } from "../lib/simulator";
import { createLocalRepository, type AsyncRepository } from "../lib/local-repository";
import { createSimulatorRepositories, loadSimulatorDomain, saveSimulatorDomain } from "../lib/simulator-repositories";
import { createSupabaseAppRepository } from "../lib/supabase-app-repository";
import { isSupabaseConfigured, getSupabaseBrowserClient } from "../lib/supabase-client";
import { createSupabaseWorkflowGateway } from "../lib/supabase-workflows";
import { resolveProspectingStageMove, migrateMoverNoteCategories, type MoverCategory, type ProspectingBlocker } from "../lib/prospecting-stage-rules";
import { createBaseOpportunityCopy, normalizeOpportunityFunnel } from "../lib/opportunity-base";
import { RepositoryError, normalizeRepositoryError, repositoryErrorDiagnostic, repositoryErrorRecoveryGuidance } from "../lib/repository-error";
import type { TerritoryInput } from "../lib/territory";
import type { NetworkInput } from "../lib/network";
import { managedUserToConsultant, type AccessRoleInput, type BusinessVerticalInput, type CommercialRegionInput, type ManagedUserInput } from "../lib/user-management";
import type { SchoolImportResult, SchoolImportRow, SchoolImportValidation } from "../lib/school-import";
import type { NetworkImportResult, NetworkImportRow, NetworkImportValidation } from "../lib/network-import";
import type { OpportunityImportResult, OpportunityImportRow, OpportunityImportValidation } from "../lib/opportunity-import";
import { appendPipelinePageItems, pipelinePageKey, type PipelinePage, type PipelinePageRequest } from "../lib/pipeline-pagination";
import { OpportunityImportModal } from "./opportunity-import-modal";
import { SimulatorPanel } from "./sm-simulator";
import { CoreMatrix } from "./core-matrix";
import type { OpportunityFormInput, OpportunityHistoryPage, OpportunityNote } from "../lib/opportunity-history";

export type MasterCollection = "accounts" | "networks" | "territories";
type SaveMasterCollection = "accounts";
export type MasterData = { accounts: Account[]; networks: Network[]; territories: Territory[]; commercialRegions: CommercialRegion[]; businessVerticals: BusinessVertical[]; consultants: Consultant[]; userProfiles: UserProfileSummary[]; accessRoles: AccessRole[]; canManageMasterData: boolean };
type MasterRecord = Account;
type PersistedStore = { opportunities: Opportunity[]; master: MasterData; moverNotes: Record<string, string>; simulations: Record<string, SimulationRecord[]>; parameters: CommercialParameters; approvals: SimulationApproval[]; generatedProposals: GeneratedProposal[]; activeRole: SimulationRole };
type AppPersistedStore = Pick<PersistedStore, "opportunities" | "master" | "moverNotes">;
type AppRepository = AsyncRepository<AppPersistedStore> & {
  saveSchool?: (account: Account, network?: Network, omitCommercialIntelligence?: boolean) => Promise<Account>;
  validateSchoolImport?: (rows: SchoolImportRow[]) => Promise<SchoolImportValidation>;
  importSchools?: (rows: SchoolImportRow[]) => Promise<{ result: SchoolImportResult; accounts: Account[] }>;
  validateOpportunityImport?: (rows: OpportunityImportRow[]) => Promise<OpportunityImportValidation>;
  importOpportunities?: (rows: OpportunityImportRow[], filename: string) => Promise<OpportunityImportResult>;
  loadPipelinePage?: (request: PipelinePageRequest, accounts: Account[]) => Promise<PipelinePage<Opportunity>>;
  loadOpportunity?: (id: string, accounts: Account[]) => Promise<Opportunity | null>;
  loadOpportunityHistory?: (id: string, cursor?: { occurredAt: string; id: string }) => Promise<OpportunityHistoryPage>;
  loadOpportunityNotes?: (id: string) => Promise<OpportunityNote[]>;
  addOpportunityNote?: (id: string, content: string) => Promise<OpportunityNote>;
  createOpportunity?: (input: OpportunityFormInput, accounts: Account[]) => Promise<Opportunity>;
  updateOpportunity?: (id: string, input: OpportunityFormInput, accounts: Account[]) => Promise<Opportunity>;
  saveOpportunityContext?: (opportunity: Opportunity) => Promise<void>;
  saveMoverAnswers?: (id: string, answers: Record<string, string>) => Promise<void>;
  validateNetworkImport?: (rows: NetworkImportRow[]) => Promise<NetworkImportValidation>;
  importNetworks?: (rows: NetworkImportRow[]) => Promise<{ result: NetworkImportResult; networks: Network[] }>;
  inactivateSchool?: (id: string) => Promise<Account>;
  saveTerritory?: (input: TerritoryInput) => Promise<Territory>;
  saveNetwork?: (input: NetworkInput) => Promise<Network>;
  saveManagedUser?: (input: ManagedUserInput) => Promise<UserProfileSummary>;
  resetManagedUserPassword?: (userId: string, password: string) => Promise<void>;
  saveAccessRole?: (input: AccessRoleInput) => Promise<AccessRole>;
  saveBusinessVertical?: (input: BusinessVerticalInput) => Promise<BusinessVertical>;
  saveCommercialRegion?: (input: CommercialRegionInput) => Promise<CommercialRegion>;
};
const seedMasterData = (): MasterData => ({ accounts: seedAccounts, networks: seedNetworks, territories: seedTerritories, commercialRegions: seedCommercialRegions, businessVerticals: seedBusinessVerticals, consultants: seedConsultants, userProfiles: seedUserProfiles, accessRoles: seedAccessRoles, canManageMasterData: true });
const withoutLegacySchoolFields = (account: Account) => {
  const normalized = { ...account } as Account & Record<string, unknown>;
  ["commercialMo", "previousTerritory", "complement", "municipalityCode", "microregion", "mesoregion"].forEach(key => delete normalized[key]);
  return { ...normalized, nec: account.nec ?? "Não", enrollmentYear: account.enrollmentYear ?? new Date().getFullYear() } as Account;
};
const normalizeTerritory = (territory: Territory, regions: CommercialRegion[], verticals: BusinessVertical[]): Territory => {
  const legacy = territory as Territory & { regionId?: string; verticalId?: string };
  const regionId = legacy.regionId ?? regions.find(item => item.name === territory.regional)?.id ?? regions[0]?.id ?? "";
  const verticalId = legacy.verticalId ?? verticals.find(item => item.name === territory.vertical)?.id ?? verticals[0]?.id ?? "";
  return {
    id: territory.id,
    code: territory.code,
    name: territory.name,
    regionId,
    regional: regions.find(item => item.id === regionId)?.name ?? territory.regional ?? "",
    verticalId,
    vertical: verticals.find(item => item.id === verticalId)?.name ?? territory.vertical ?? "",
  };
};
const normalizeMasterData = (value?: Partial<MasterData> | null): MasterData => {
  const commercialRegions = value?.commercialRegions ?? seedCommercialRegions;
  const businessVerticals = value?.businessVerticals ?? seedBusinessVerticals;
  return ({
  accounts: (value?.accounts ?? []).map(account => ({
    ...withoutLegacySchoolFields(account),
    contact: {
      ...account.contact,
      relationshipRole: account.contact.relationshipRole ?? account.contact.role,
      phone: account.contact.phone ?? "",
      isPrimary: account.contact.isPrimary ?? true,
      validTo: account.contact.validTo ?? null,
    },
  })), networks: (value?.networks ?? []).map(network => ({
    ...network,
    code: network.code ?? network.id,
    municipalityCode: network.municipalityCode ?? "",
    complement: network.complement ?? "",
    microregion: network.microregion ?? "",
    mesoregion: network.mesoregion ?? "",
  })), territories: (value?.territories ?? []).map(territory => normalizeTerritory(territory, commercialRegions, businessVerticals)),
  commercialRegions,
  businessVerticals,
  consultants: (value?.consultants ?? []).map((consultant, index) => ({
    ...consultant,
    profileId: consultant.profileId ?? consultant.id,
    employeeCode: consultant.employeeCode ?? `LOCAL-${String(index + 1).padStart(3, "0")}`,
    accessRoleCode: consultant.accessRoleCode ?? "consultant",
    managerId: consultant.managerId ?? "",
    directorId: consultant.directorId ?? "",
  })),
  userProfiles: value?.userProfiles ?? seedUserProfiles,
  accessRoles: value?.accessRoles ?? seedAccessRoles,
  canManageMasterData: value?.canManageMasterData ?? true,
  });
};
const normalizeSimulationRole = (role: unknown): SimulationRole => role === "Gerente Nacional" ? "Diretoria" : role === "Gerente Regional" || role === "Diretoria" || role === "Administrador" || role === "Consultor" ? role : "Consultor";
const migratePersistedStore = (legacy: unknown) => {
  const value = (legacy && typeof legacy === "object" ? legacy : {}) as Partial<PersistedStore>;
  const parameters = sanitizeCommercialParameters({ ...defaultCommercialParameters(), ...(value.parameters ?? {}), products: value.parameters?.products ?? defaultCommercialParameters().products, approvalTiers: value.parameters?.approvalTiers ?? defaultCommercialParameters().approvalTiers });
  const simulations = Object.fromEntries(Object.entries(value.simulations ?? {}).map(([opportunityId, records]) => [opportunityId, (records ?? []).map(record => ({ ...record, parametersVersion: record.parametersVersion ?? parameters.version, auditStatus: record.parametersSnapshot ? "Completo" : "Parâmetros históricos indisponíveis" }))]));
  const approvals = (value.approvals ?? []).map(approval => ({
    ...approval,
    requestedBy: normalizeSimulationRole(approval.requestedBy),
    requiredRole: normalizeSimulationRole(approval.requiredRole),
    comments: approval.comments.map(comment => ({ ...comment, author: normalizeSimulationRole(comment.author) })),
    events: (approval.events ?? [{ type: "Solicitada" as const, author: approval.requestedBy, text: approval.justification, createdAt: approval.createdAt }, ...approval.comments.map(comment => ({ type: "Comentada" as const, author: comment.author, text: comment.text, createdAt: comment.createdAt }))]).map(event => ({ ...event, author: normalizeSimulationRole(event.author) })),
  }));
  const generatedProposals = (value.generatedProposals ?? []).map(proposal => ({ ...proposal, publicContent: proposal.publicContent ?? { schoolName: proposal.customerSummary.schoolName, products: proposal.customerSummary.products.map(name => ({ name, segment: "A definir", quantity: 0, value: 0, discount: 0 })), negotiatedValue: proposal.customerSummary.value, years: proposal.customerSummary.years, installments: proposal.customerSummary.installments, observations: proposal.customerSummary.observations, generatedAt: proposal.createdAt } }));
  return { value: { opportunities: (value.opportunities ?? []).map(normalizeOpportunityFunnel), master: normalizeMasterData(value.master), moverNotes: value.moverNotes ?? {}, simulations, parameters, approvals, generatedProposals, activeRole: normalizeSimulationRole(value.activeRole) }, backup: legacy } as { value: PersistedStore; backup: unknown };
};
type Store = { opportunities: Opportunity[]; loadPipelinePage: (request: PipelinePageRequest) => Promise<PipelinePage<Opportunity>>; loadOpportunity: (id: string) => Promise<Opportunity | null>; loadOpportunityHistory: (id: string, cursor?: { occurredAt: string; id: string }) => Promise<OpportunityHistoryPage>; loadOpportunityNotes: (id: string) => Promise<OpportunityNote[]>; addOpportunityNote: (id: string, content: string) => Promise<OpportunityNote>; createOpportunity: (input: OpportunityFormInput) => Promise<Opportunity>; updateOpportunity: (id: string, input: OpportunityFormInput) => Promise<Opportunity>; move: (id: string, stage: Stage, moverAnswers?: Record<string, string>) => void; add: (stage: Stage, funnel: OpportunityFunnel) => void; createBaseCopy: (sourceId: string) => string | null; saveProducts: (id: string, products: OpportunityProduct[]) => void; saveCoreMatrix: (id: string, rows: OpportunityCoreRow[]) => void; saveCommercialContext: (id: string, changes: Pick<Opportunity, "currentCompetitor" | "commercialDealType" | "contractYears" | "exitWindow">) => void; saveMoverAnswers: (id: string, answers: Record<string, string>) => Promise<void>; simulations: Record<string, SimulationRecord[]>; saveSimulation: (record: SimulationRecord) => void; parameters: CommercialParameters; saveParameters: (parameters: CommercialParameters) => void; approvals: SimulationApproval[]; requestApproval: (approval: SimulationApproval) => void; addApprovalComment: (id: string, comment: string) => void; decideApproval: (id: string, status: "Aprovada" | "Recusada", comment: string) => void; generatedProposals: GeneratedProposal[]; saveGeneratedProposal: (proposal: GeneratedProposal) => void; activeRole: SimulationRole; setActiveRole: (role: SimulationRole) => void; master: MasterData; saveMaster: (collection: SaveMasterCollection, record: MasterRecord) => void; saveSchool: (account: Account, network?: Network, omitCommercialIntelligence?: boolean) => Promise<void>; validateSchoolImport: (rows: SchoolImportRow[]) => Promise<SchoolImportValidation>; importSchools: (rows: SchoolImportRow[]) => Promise<SchoolImportResult>; validateOpportunityImport: (rows: OpportunityImportRow[]) => Promise<OpportunityImportValidation>; importOpportunities: (rows: OpportunityImportRow[], filename: string) => Promise<OpportunityImportResult>; validateNetworkImport: (rows: NetworkImportRow[]) => Promise<NetworkImportValidation>; importNetworks: (rows: NetworkImportRow[]) => Promise<NetworkImportResult>; inactivateSchool: (id: string) => Promise<void>; saveTerritory: (input: TerritoryInput) => Promise<void>; saveNetwork: (input: NetworkInput) => Promise<void>; saveManagedUser: (input: ManagedUserInput) => Promise<UserProfileSummary>; resetManagedUserPassword: (userId: string, password: string) => Promise<void>; saveAccessRole: (input: AccessRoleInput) => Promise<AccessRole>; saveBusinessVertical: (input: BusinessVerticalInput) => Promise<BusinessVertical>; saveCommercialRegion: (input: CommercialRegionInput) => Promise<CommercialRegion>; moverNotes: Record<string, string>; setMoverNote: (opportunityId: string, field: string, value: string) => void };
const OpportunityContext = createContext<Store | null>(null);
export const useOpportunities = () => { const store = useContext(OpportunityContext); if (!store) throw new Error("Missing provider"); return store; };

type CommercialField = keyof Pick<Account, "province" | "confession" | "isNetwork" | "smAdoption" | "strategy" | "ftdOpening" | "aiActionPlan" | "healthScore" | "relationshipTemperature" | "riskSignal" | "growthPotential" | "isKeyAccount" | "portfolioType" | "currentNetRevenue" | "smDirectActivation" | "ecosExperience" | "bettStand" | "bettSponsored">;
type CommercialDraft = Partial<Record<CommercialField, string | string[]>>;
type CommercialInput = { key: CommercialField; label: string; kind: "text" | "number" | "currency" | "select" | "multiselect" | "textarea"; options?: readonly string[] };

const YES_NO_OPTIONS = ["Sim", "Não"] as const;
const STRATEGY_OPTIONS = SCHOOL_STRATEGIES;
const CONFESSION_OPTIONS = ["Católica", "Laica"] as const;
const RELATIONSHIP_TEMPERATURE_OPTIONS = ["Bloqueador", "Frio - Transacional", "Morno - Parceiro", "Não mapeado", "Quente - Embaixador"] as const;
const RISK_SIGNAL_OPTIONS = ["Nenhum — escola estável", "Concorrente em conversa avançada", "Troca recente de direção ou grupo controlador", "Restrição financeira da escola", "Mudança de coordenação pedagógica", "Reclamação ativa de material ou atendimento", "Queda de alunos no último ano"] as const;
const GROWTH_POTENTIAL_OPTIONS = ["Nenhum identificado", "Baixo — fricção alta", "Médio — âncora claro", "Alto — multiproduto evidente"] as const;

function CommercialContextGroup({ title, fields, inputs, school, open, toggle, draft, setDraft, requestConfirmation, saveMaster }: { title: string; fields: ContextFields; inputs: CommercialInput[]; school?: Account; open: boolean; toggle: () => void; draft: CommercialDraft; setDraft: React.Dispatch<React.SetStateAction<CommercialDraft>>; requestConfirmation: (request: ConfirmationRequest) => void; saveMaster: (collection: SaveMasterCollection, record: MasterRecord) => void }) {
  const keys = inputs.map(input => input.key);
  const changed = keys.some(key => Object.prototype.hasOwnProperty.call(draft, key));
  const discard = () => setDraft(current => Object.fromEntries(Object.entries(current).filter(([key]) => !keys.includes(key as CommercialField))) as CommercialDraft);
  const read = (input: CommercialInput) => { const value = draft[input.key] ?? school?.[input.key]; return Array.isArray(value) ? value.join(", ") : value == null ? "" : String(value); };
  const readMany = (input: CommercialInput): string[] => { const value = draft[input.key] ?? school?.[input.key]; return Array.isArray(value) ? value : []; };
  const save = () => {
    if (!school || !changed) return;
    const changes: Partial<Account> = {};
    inputs.forEach(input => {
      if (!Object.prototype.hasOwnProperty.call(draft, input.key)) return;
      const raw = draft[input.key] ?? "";
      const value = input.kind === "multiselect" ? (Array.isArray(raw) && raw.length ? raw : undefined) : input.kind === "number" || input.kind === "currency" ? (typeof raw === "string" && raw.trim() === "" ? undefined : Number(String(raw).replace(",", "."))) : (raw || undefined);
      if (value === undefined || typeof value === "string" || Array.isArray(value) || Number.isFinite(value)) Object.assign(changes, { [input.key]: value });
    });
    requestConfirmation({ title: `Salvar ${title}`, description: `Deseja salvar as alterações em ${title.toLowerCase()}?`, success: `${title} atualizado com sucesso.`, confirm: () => { saveMaster("accounts", { ...school, ...changes }); discard(); }, cancel: discard });
  };
  return <section className="accordion"><button onClick={toggle} aria-expanded={open}><span>{title}</span><ChevronDown size={15} className={open ? "turned" : ""} /></button>{open && <><dl>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl><div className="context-controls commercial-context-controls">{inputs.map(input => <label key={input.key}>{input.label}{input.kind === "select" ? <select value={read(input)} disabled={!school} onChange={event => setDraft(current => ({ ...current, [input.key]: event.target.value }))}><option value="">Selecione</option>{input.options?.map(option => <option key={option} value={option}>{option}</option>)}</select> : input.kind === "multiselect" ? <details className="context-multiselect"><summary>{readMany(input).length ? readMany(input).join(", ") : "Selecione os produtos"}</summary><div>{input.options?.map(option => { const selected = readMany(input).includes(option); return <label key={option}><input type="checkbox" checked={selected} disabled={!school} onChange={() => setDraft(current => { const draftValue = current[input.key]; const values: string[] = Array.isArray(draftValue) ? draftValue : readMany(input); return { ...current, [input.key]: selected ? values.filter(value => value !== option) : [...values, option] }; })} />{option}</label>; })}</div></details> : input.kind === "textarea" ? <textarea value={read(input)} disabled={!school} onChange={event => setDraft(current => ({ ...current, [input.key]: event.target.value }))} placeholder="Preencha a informação" /> : <span className={input.kind === "currency" ? "context-currency-input" : ""}>{input.kind === "currency" && <i>R$</i>}<input type={input.kind === "text" ? "text" : "number"} inputMode={input.kind === "text" ? undefined : "decimal"} step="any" value={read(input)} disabled={!school} onChange={event => setDraft(current => ({ ...current, [input.key]: event.target.value }))} placeholder={input.kind === "currency" ? "0,00" : "Preencha a informação"} /></span>}</label>)}</div><footer className="context-actions"><button className="secondary-button" onClick={discard} disabled={!changed}>Cancelar</button><button className="dark-button" onClick={save} disabled={!school || !changed}>Salvar alterações</button></footer></>}</section>;
}

function ContextAccordion({ opportunity, view, requestConfirmation }: { opportunity: Opportunity; view: "data" | "mover"; requestConfirmation: (request: ConfirmationRequest) => void }) {
  const [open, setOpen] = useState<string[]>([]);
  const [draft, setDraft] = useState<CommercialDraft>({});
  const [openMover, setOpenMover] = useState<string[]>([]);
  const [moverDraft, setMoverDraft] = useState<Record<string, string>>({});
  const { master, saveMaster, moverNotes, saveMoverAnswers } = useOpportunities();
  const school = master.accounts.find(item => item.id === opportunity.accountId);
  const network = master.networks.find(item => item.id === school?.networkId);
  const toggle = (title: string) => setOpen(items => items.includes(title) ? items.filter(item => item !== title) : [...items, title]);
  const toggleMover = (title: string) => setOpenMover(items => items.includes(title) ? items.filter(item => item !== title) : [...items, title]);
  const schoolFields: ContextFields = [["Nome da Escola", school?.schoolName ?? opportunity.schoolName], ["CNPJ", school?.cnpj], ["SIC", school?.sic], ["Rede", school?.isNetwork ?? ((school?.networkType ?? "Independente") !== "Independente" ? "Sim" : "Não")], ["Congregação", school?.congregation ?? opportunity.congregation], ["Província", school?.province]];
  const locationFields: ContextFields = [["UF", school?.state ?? opportunity.state], ["Município", school?.city ?? opportunity.city], ["Logradouro", school?.street], ["Bairro", school?.neighborhood]];
  const educationFields: ContextFields = [["Total de Alunos", school?.totalStudents ?? opportunity.totalStudents], ["Educação Infantil", school?.earlyChildhoodStudents], ["Ensino Fundamental I", school?.elementaryOneStudents], ["Ensino Fundamental II", school?.elementaryTwoStudents], ["Ensino Médio", school?.highSchoolStudents]];
  const intelligenceFields: ContextFields = [];
  const managementFields: ContextFields = [["Consultor Responsável", school?.consultant?.name ?? opportunity.owner.name], ["Gestor", school?.manager], ["Território Comercial", school?.salesTerritory ?? opportunity.territory], ["Vertical Comercial", school?.commercialVertical ?? opportunity.vertical]];
  const schoolInputs: CommercialInput[] = [{ key: "province", label: "Província", kind: "text" }, { key: "confession", label: "Confissão", kind: "select", options: CONFESSION_OPTIONS }, { key: "isNetwork", label: "Rede", kind: "select", options: YES_NO_OPTIONS }];
  const educationInputs: CommercialInput[] = [{ key: "smAdoption", label: "Adoção SM", kind: "multiselect", options: seedProducts.map(product => product.name) }];
  const intelligenceInputs: CommercialInput[] = [{ key: "strategy", label: "Estratégia", kind: "select", options: STRATEGY_OPTIONS }, { key: "ftdOpening", label: "Abertura FTD", kind: "select", options: YES_NO_OPTIONS }, { key: "aiActionPlan", label: "Mini Plano de Ação (IA)", kind: "textarea" }, { key: "healthScore", label: "Health Score", kind: "number" }, { key: "relationshipTemperature", label: "Temperatura do Relacionamento", kind: "select", options: RELATIONSHIP_TEMPERATURE_OPTIONS }, { key: "riskSignal", label: "Sinal de Risco", kind: "select", options: RISK_SIGNAL_OPTIONS }, { key: "growthPotential", label: "Potencial de Crescimento", kind: "select", options: GROWTH_POTENTIAL_OPTIONS }, { key: "isKeyAccount", label: "Grandes contas", kind: "select", options: YES_NO_OPTIONS }];
  const managementInputs: CommercialInput[] = [{ key: "portfolioType", label: "Tipo de Carteira", kind: "select", options: ["Prospecção", "Base"] }, { key: "currentNetRevenue", label: "Faturamento Atual (Líquido)", kind: "currency" }, { key: "smDirectActivation", label: "Ativação SM Direto", kind: "number" }, { key: "ecosExperience", label: "Ecos Experience", kind: "select", options: YES_NO_OPTIONS }, { key: "bettStand", label: "Bett Stand", kind: "select", options: YES_NO_OPTIONS }, { key: "bettSponsored", label: "Bett Patrocinado", kind: "select", options: YES_NO_OPTIONS }];
  const saveMover = () => { if (!Object.keys(moverDraft).length) return; requestConfirmation({ title: "Salvar respostas do MOVER", description: "Deseja salvar as alterações feitas nas respostas do MOVER?", success: "Respostas do MOVER salvas com sucesso.", confirm: () => { void saveMoverAnswers(opportunity.id, moverDraft).then(() => setMoverDraft({})); }, cancel: () => setMoverDraft({}) }); };
  const groupProps = { school, draft, setDraft, requestConfirmation, saveMaster };
  if (view === "mover") return <aside className="context-pane show-mover"><h3>Contexto da oportunidade</h3><div className="mover-editor"><div className="mover-groups">{Object.entries(MOVER_QUESTIONS).map(([title, questions]) => <section className="mover-group" key={title}><button onClick={() => toggleMover(title)} aria-expanded={openMover.includes(title)}><span>{title}</span><ChevronDown size={14} className={openMover.includes(title) ? "turned" : ""} /></button>{openMover.includes(title) && <div className="mover-fields">{questions.map((question, index) => { const field = `${title}-${index}`; const value = moverDraft[field] ?? moverNotes[`${opportunity.id}:${field}`] ?? ""; return <label key={field}><span>{question}</span><textarea value={value} onChange={event => setMoverDraft(current => ({ ...current, [field]: event.target.value }))} placeholder="Registre a resposta ou os próximos pontos a validar..." /></label>; })}</div>}</section>)}</div><footer className="mover-actions"><button className="secondary-button" onClick={() => setMoverDraft({})} disabled={!Object.keys(moverDraft).length}>Cancelar</button><button className="dark-button" onClick={saveMover} disabled={!Object.keys(moverDraft).length}>Salvar alterações</button></footer></div></aside>;
  return <aside className="context-pane show-data"><h3>Contexto da oportunidade</h3><CommercialContextGroup title="Dados da escola" fields={schoolFields} inputs={schoolInputs} open={open.includes("Dados da escola")} toggle={() => toggle("Dados da escola")} {...groupProps} /><ContextGroup title="Endereço e Localização" fields={locationFields} open={open.includes("Endereço e Localização")} toggle={() => toggle("Endereço e Localização")} /><CommercialContextGroup title="Dados Educacionais" fields={educationFields} inputs={educationInputs} open={open.includes("Dados Educacionais")} toggle={() => toggle("Dados Educacionais")} {...groupProps} /><CommercialContextGroup title="Inteligência Comercial" fields={intelligenceFields} inputs={intelligenceInputs} open={open.includes("Inteligência Comercial")} toggle={() => toggle("Inteligência Comercial")} {...groupProps} /><CommercialContextGroup title="Gestão Comercial" fields={managementFields} inputs={managementInputs} open={open.includes("Gestão Comercial")} toggle={() => toggle("Gestão Comercial")} {...groupProps} /></aside>;
}

type InitializationState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; error: RepositoryError };

const warnRepositoryFailure = (message: string, error: unknown, source: string) => {
  console.warn(message, repositoryErrorDiagnostic(error, source));
};

function CrmInitializationScreen({ state }: { state: Exclude<InitializationState, { status: "ready" }> }) {
  const failed = state.status === "error";
  return <main className={`crm-initialization-page ${failed ? "is-error" : "is-loading"}`}>
    <section className="crm-initialization-card" role={failed ? "alert" : "status"} aria-live="polite">
      <span className="crm-initialization-brand"><Sparkles size={17} /> CRM Comercial</span>
      <div className="crm-initialization-icon" aria-hidden="true">{failed ? <CircleAlert size={25} /> : <Database size={24} />}</div>
      <h1>{failed ? "Não foi possível acessar os dados" : "Carregando o CRM"}</h1>
      <p>{failed
        ? "O acesso ao banco de dados foi interrompido. Nenhuma alteração foi salva e dados fictícios não foram carregados."
        : "Estamos preparando as informações comerciais com segurança."}</p>
      {failed && <>
        <p className="crm-initialization-recovery">{repositoryErrorRecoveryGuidance(state.error, "inicialização do CRM")}</p>
        <small>Origem: {state.error.source}</small>
        {state.error.code && <small>Referência técnica: {state.error.code}</small>}
        <button type="button" onClick={() => window.location.reload()}><RefreshCw size={16} /> Tentar novamente</button>
      </>}
      {!failed && <i className="crm-initialization-progress" aria-hidden="true" />}
    </section>
  </main>;
}

export function OpportunityProvider({ children }: { children: React.ReactNode }) {
  const cloneSeed = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
  const pathname = usePathname();
  const loginPage = pathname === "/login";
  const [initialization, setInitialization] = useState<InitializationState>({ status: "loading" });
  const [opportunities, setOpportunities] = useState(() => cloneSeed(seedOpportunities));
  const [master, setMaster] = useState<MasterData>(() => cloneSeed(seedMasterData())); const [moverNotes, setMoverNotes] = useState<Record<string, string>>({});
  const [simulations, setSimulations] = useState<Record<string, SimulationRecord[]>>({});
  const [parameters, setParameters] = useState<CommercialParameters>(() => defaultCommercialParameters());
  const [approvals, setApprovals] = useState<SimulationApproval[]>([]);
  const [generatedProposals, setGeneratedProposals] = useState<GeneratedProposal[]>([]);
  const [activeRole, setActiveRole] = useState<SimulationRole>("Consultor");
  const hydrated = useRef(false);
  const legacyRepository = useRef(createLocalRepository<PersistedStore>("crm-sm-educacao", 2, migratePersistedStore));
  const appRepository = useRef<AppRepository>(isSupabaseConfigured()
    ? createSupabaseAppRepository()
    : createLocalRepository<AppPersistedStore>("crm-sm-educacao:app", 10, legacy => { const value = (legacy && typeof legacy === "object" ? legacy : {}) as Partial<AppPersistedStore>; return { value: { opportunities: (value.opportunities ?? []).map(normalizeOpportunityFunnel), master: normalizeMasterData(value.master), moverNotes: value.moverNotes ?? {} }, backup: legacy }; }));
  const simulatorRepositories = useRef(createSimulatorRepositories());
  const workflowGateway = useRef(createSupabaseWorkflowGateway());
  useEffect(() => { let alive = true; void (async () => {
    if (loginPage) {
      setInitialization({ status: "ready" });
      return;
    }
    try {
      if (isSupabaseConfigured()) {
        const client = getSupabaseBrowserClient();
        if (!client) throw new Error("Cliente Supabase indisponível.");
        const session = await client.auth.getSession();
        if (session.error) throw normalizeRepositoryError(session.error, "sessão do usuário");
        if (!session.data.session) {
          window.location.replace("/login");
          return;
        }
      }
      const [app, legacy] = await Promise.all([appRepository.current.load(), legacyRepository.current.load()]);
      if (!alive) return;
      if (isSupabaseConfigured() && !app) throw new Error("A sessão foi encerrada durante o carregamento do CRM.");
      const core = isSupabaseConfigured() ? app : (app ?? legacy);
      const loadedMaster = core?.master ? normalizeMasterData(core.master) : cloneSeed(seedMasterData());
      let loadedOpportunities = (core?.opportunities ?? cloneSeed(seedOpportunities)).map(normalizeOpportunityFunnel);
      const domain = await loadSimulatorDomain(simulatorRepositories.current, { simulations: {}, parameters: defaultCommercialParameters(), approvals: [], proposals: [], profile: "Consultor" }, legacy);
      if (!alive) return;
      const loadedParameters = sanitizeCommercialParameters(domain.parameters);
      let loadedSimulations = domain.simulations;
      let loadedApprovals = domain.approvals;
      let loadedProposals = domain.proposals;
      loadedOpportunities = loadedOpportunities.map(opportunity => {
        if (opportunity.coreMatrix) return { ...opportunity, coreMatrix: { ...opportunity.coreMatrix, rows: normalizeOpportunityCoreRows(opportunity.coreMatrix.rows, loadedParameters) } };
        const account = loadedMaster.accounts.find(item => item.id === opportunity.accountId);
        const matrix = createInitialOpportunityCoreMatrix(opportunity, account, loadedSimulations[opportunity.id] ?? [], loadedParameters);
        const synchronized = synchronizeOpportunityCoreMatrix({ opportunity, account, matrix, simulations: loadedSimulations[opportunity.id] ?? [], approvals: loadedApprovals, proposals: loadedProposals, parameters: loadedParameters, actor: domain.profile });
        loadedSimulations = { ...loadedSimulations, [opportunity.id]: synchronized.simulations };
        loadedApprovals = synchronized.approvals;
        loadedProposals = synchronized.proposals;
        return synchronized.opportunity;
      });
      setOpportunities(loadedOpportunities);
      setMaster(loadedMaster);
      setMoverNotes(migrateMoverNoteCategories(core?.moverNotes ?? {}));
      setSimulations(loadedSimulations);
      setParameters(loadedParameters);
      setApprovals(loadedApprovals);
      setGeneratedProposals(loadedProposals);
      setActiveRole(domain.profile);
      hydrated.current = true;
      setInitialization({ status: "ready" });
    } catch (error) {
      hydrated.current = false;
      const normalized = normalizeRepositoryError(error, "inicialização do CRM", "Não foi possível carregar os dados do CRM.");
      warnRepositoryFailure("Falha controlada ao inicializar o CRM.", normalized, normalized.source);
      if (alive) setInitialization({ status: "error", error: normalized });
    }
  })(); return () => { alive = false; }; }, [loginPage]);
  useEffect(() => { if (!hydrated.current) return; void appRepository.current.save({ opportunities, master, moverNotes }).catch(error => warnRepositoryFailure("Não foi possível salvar o CRM no Supabase.", error, "salvamento do CRM")); }, [opportunities, master, moverNotes]);
  useEffect(() => { if (!hydrated.current) return; void saveSimulatorDomain(simulatorRepositories.current, { simulations, parameters, approvals, proposals: generatedProposals, profile: activeRole }).catch(error => warnRepositoryFailure("Não foi possível salvar os dados do simulador.", error, "salvamento do simulador")); }, [simulations, parameters, approvals, generatedProposals, activeRole]);
  const move = (id: string, stage: Stage, moverAnswers?: Record<string, string>) => {
    const previousStage = opportunities.find(item => item.id === id)?.stage;
    setOpportunities(items => items.map(item => item.id === id ? { ...item, stage, updatedAt: new Date().toISOString() } : item));
    const persist = async () => {
      await workflowGateway.current.transition(id, stage, moverAnswers);
      if (moverAnswers && Object.keys(moverAnswers).length) setMoverNotes(current => ({ ...current, ...Object.fromEntries(Object.entries(moverAnswers).map(([field, value]) => [`${id}:${field}`, value])) }));
    };
    void persist().catch(error => {
      if (previousStage) {
        setOpportunities(items => items.map(item => item.id === id && item.stage === stage
          ? { ...item, stage: previousStage, updatedAt: new Date().toISOString() }
          : item));
      }
      warnRepositoryFailure("A transição não foi persistida no Supabase.", error, "transição da oportunidade");
    });
  };
  const loadPipelinePage = async (request: PipelinePageRequest): Promise<PipelinePage<Opportunity>> => {
    const repository = appRepository.current;
    const remote = repository.loadPipelinePage;
    if (remote) {
      return remote(request, master.accounts);
    }
    const source = opportunities
      .filter(item => item.funnel === request.funnel && (!request.stage || item.stage === request.stage))
      .filter(item => !request.query || `${item.schoolName} ${item.number} ${item.description}`.toLocaleLowerCase("pt-BR").includes(request.query.toLocaleLowerCase("pt-BR")))
      .filter(item => !request.consultantId || item.consultantId === request.consultantId)
      .filter(item => !request.territoryId || item.territoryId === request.territoryId)
      .sort((left, right) => `${right.createdAt}:${right.id}`.localeCompare(`${left.createdAt}:${left.id}`));
    const start = request.cursor ? source.findIndex(item => item.id === request.cursor?.id) + 1 : 0;
    const items = source.slice(Math.max(start, 0), Math.max(start, 0) + request.limit);
    const last = items.at(-1);
    return { items, total: source.length, hasMore: start + items.length < source.length, nextCursor: last ? { createdAt: last.createdAt, id: last.id } : undefined };
  };
  const loadOpportunity = async (id: string) => {
    const repository = appRepository.current;
    const remote = repository.loadOpportunity;
    if (remote) {
      const opportunity = await remote(id, master.accounts);
      if (opportunity) setOpportunities(current => [opportunity, ...current.filter(item => item.id !== opportunity.id)]);
      return opportunity;
    }
    return opportunities.find(item => item.id === id) ?? null;
  };
  const loadOpportunityHistory = (id: string, cursor?: { occurredAt: string; id: string }) => appRepository.current.loadOpportunityHistory
    ? appRepository.current.loadOpportunityHistory(id, cursor)
    : Promise.resolve({ items: [], total: 0, hasMore: false });
  const loadOpportunityNotes = (id: string) => appRepository.current.loadOpportunityNotes
    ? appRepository.current.loadOpportunityNotes(id)
    : Promise.resolve([]);
  const addOpportunityNote = async (id: string, content: string) => {
    if (!appRepository.current.addOpportunityNote) throw new Error("Notas reais exigem conexão com o Supabase.");
    return appRepository.current.addOpportunityNote(id, content);
  };
  const createOpportunity = async (input: OpportunityFormInput) => {
    if (!appRepository.current.createOpportunity) throw new Error("O cadastro real exige conexão com o Supabase.");
    const created = await appRepository.current.createOpportunity(input, master.accounts);
    setOpportunities(current => [created, ...current.filter(item => item.id !== created.id)]);
    return created;
  };
  const updateOpportunity = async (id: string, input: OpportunityFormInput) => {
    if (!appRepository.current.updateOpportunity) throw new Error("A edição real exige conexão com o Supabase.");
    const updated = await appRepository.current.updateOpportunity(id, input, master.accounts);
    setOpportunities(current => current.map(item => item.id === id ? updated : item));
    return updated;
  };
  const saveProducts = (id: string, products: OpportunityProduct[]) => setOpportunities(items => items.map(item => item.id === id ? { ...item, products, updatedAt: new Date().toISOString() } : item));
  const commitCoreMatrix = (id: string, rows: OpportunityCoreRow[], records: SimulationRecord[]) => {
    const opportunity = opportunities.find(item => item.id === id);
    if (!opportunity) return;
    const updatedAt = new Date().toISOString();
    const matrix = { rows: normalizeOpportunityCoreRows(rows, parameters), updatedAt, source: "products" } as const;
    const synchronized = synchronizeOpportunityCoreMatrix({ opportunity, account: master.accounts.find(item => item.id === opportunity.accountId), matrix, simulations: records, approvals, proposals: generatedProposals, parameters, actor: activeRole });
    setOpportunities(items => items.map(item => item.id === id ? synchronized.opportunity : item));
    setSimulations(current => ({ ...current, [id]: synchronized.simulations }));
    setApprovals(synchronized.approvals);
    setGeneratedProposals(synchronized.proposals);
  };
  const saveCoreMatrix = (id: string, rows: OpportunityCoreRow[]) => {
    commitCoreMatrix(id, rows, simulations[id] ?? []);
    void workflowGateway.current.saveCoreMatrix(id, rows).catch(error => {
      warnRepositoryFailure("A Matriz de Core não foi persistida no Supabase.", error, "Matriz de Core");
    });
  };
  const saveCommercialContext = (id: string, changes: Pick<Opportunity, "currentCompetitor" | "commercialDealType" | "contractYears" | "exitWindow">) => setOpportunities(items => items.map(item => {
    if (item.id !== id) return item;
    const updated = { ...item, ...changes, updatedAt: new Date().toISOString() };
    void appRepository.current.saveOpportunityContext?.(updated).catch(error => warnRepositoryFailure("O contexto não foi persistido no Supabase.", error, "contexto da oportunidade"));
    return updated;
  }));
  const saveMoverAnswers = async (id: string, answers: Record<string, string>) => {
    if (appRepository.current.saveMoverAnswers) await appRepository.current.saveMoverAnswers(id, answers);
    setMoverNotes(current => ({ ...current, ...Object.fromEntries(Object.entries(answers).map(([field, value]) => [`${id}:${field}`, value])) }));
  };
  const saveSimulation = (record: SimulationRecord) => {
    setSimulations(current => {
      const records = current[record.opportunityId] ?? [];
      return { ...current, [record.opportunityId]: records.some(item => item.id === record.id) ? records.map(item => item.id === record.id ? record : item) : [...records, record] };
    });
    void workflowGateway.current.saveSimulation(record).catch(error => {
      warnRepositoryFailure("A simulação não foi persistida no Supabase.", error, "simulação");
    });
  };
  const requestApproval = (approval: SimulationApproval) => {
    setApprovals(current => current.some(item => item.id === approval.id) ? current.map(item => item.id === approval.id ? approval : item) : [...current, approval]);
    void workflowGateway.current.submitApproval(approval).then(remoteId => {
      if (!remoteId) return;
      setApprovals(current => current.map(item => item.id === approval.id ? { ...item, id: remoteId } : item));
    }).catch(error => warnRepositoryFailure("A solicitação de aprovação não foi persistida no Supabase.", error, "solicitação de aprovação"));
  };
  const addApprovalComment = (id: string, comment: string) => {
    const text = comment.trim();
    if (!text) return;
    const createdAt = new Date().toISOString();
    setApprovals(current => current.map(item => item.id === id ? { ...item, comments: [...item.comments, { author: activeRole, text, createdAt }], events: [...(item.events ?? []), { type: "Comentada", author: activeRole, text, createdAt }] } : item));
    void workflowGateway.current.commentApproval(id, text, activeRole)
      .catch(error => warnRepositoryFailure("O comentário não foi persistido no Supabase.", error, "comentário da aprovação"));
  };
  const decideApproval = (id: string, status: "Pendente" | "Aprovada" | "Recusada", comment: string) => {
    setApprovals(current => { const target = current.find(item => item.id === id); const decidedAt = new Date().toISOString(); if (target && status !== "Pendente") setSimulations(simulations => ({ ...simulations, [target.opportunityId]: (simulations[target.opportunityId] ?? []).map(simulation => simulation.id === target.simulationId ? { ...simulation, status: status === "Aprovada" ? "Aprovado" : "Recusado", updatedAt: decidedAt } : simulation) })); return current.map(item => item.id === id ? { ...item, status: status === "Pendente" ? item.status : status, decidedAt: status === "Pendente" ? item.decidedAt : decidedAt, comments: comment.trim() ? [...item.comments, { author: activeRole, text: comment.trim(), createdAt: decidedAt }] : item.comments, events: [...(item.events ?? []), ...(comment.trim() ? [{ type: "Comentada" as const, author: activeRole, text: comment.trim(), createdAt: decidedAt }] : []), ...(status === "Pendente" ? [] : [{ type: status, author: activeRole, createdAt: decidedAt }])] } : item); });
    if (status !== "Pendente") void workflowGateway.current.decideApproval(id, status, comment)
      .catch(error => warnRepositoryFailure("A decisão de aprovação não foi persistida no Supabase.", error, "decisão da aprovação"));
  };
  const saveGeneratedProposal = (proposal: GeneratedProposal) => {
    setGeneratedProposals(current => current.some(item => item.id === proposal.id) ? current.map(item => item.id === proposal.id ? proposal : item) : [...current, proposal]);
    void workflowGateway.current.generateProposal(proposal).then(remoteId => {
      if (!remoteId) return;
      setGeneratedProposals(current => current.map(item => item.id === proposal.id ? { ...item, id: remoteId } : item));
    }).catch(error => warnRepositoryFailure("A proposta não foi persistida no Supabase.", error, "proposta"));
  };
  const add = (stage: Stage, funnel: OpportunityFunnel) => setOpportunities(items => {
    const n = items.length + 1;
    return [...items, { ...seedOpportunities[0]!, id: `nova-oportunidade-${n}`, number: `OPP-EDU-2026-${String(n).padStart(4, "0")}`, company: "Colégio La Salle Paulista", value: 25000, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), nextMeeting: new Date(Date.now() + 7 * 864e5).toISOString(), expectedCloseAt: new Date(Date.now() + 30 * 864e5).toISOString(), stage, funnel, type: "Nova Venda", description: "Nova Venda — Plataforma Educacional" }];
  });
  const createBaseCopy = (sourceId: string) => {
    const source = opportunities.find(item => item.id === sourceId);
    if (!source || source.funnel !== "prospeccao" || source.stage !== "contrato_assinado") return null;
    if (workflowGateway.current.enabled && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(source.id)) {
      void workflowGateway.current.convertToBase(source.id).then(targetId => {
        if (targetId) window.location.assign("/oportunidades/" + targetId);
      }).catch(error => warnRepositoryFailure("A conversão para Base não foi persistida no Supabase.", error, "conversão para Base"));
      return null;
    }
    const id = `oportunidade-base-${Date.now()}`;
    const number = `OPP-EDU-2026-${String(opportunities.length + 1).padStart(4, "0")}`;
    const copy = createBaseOpportunityCopy({ source, targetId: id, targetNumber: number, moverNotes, simulations: simulations[source.id] ?? [], approvals: approvals.filter(item => item.opportunityId === source.id), generatedProposals: generatedProposals.filter(item => item.opportunityId === source.id) });
    setOpportunities(items => [...items, copy.opportunity]);
    setMoverNotes(current => ({ ...current, ...copy.moverNotes }));
    setSimulations(current => ({ ...current, [id]: copy.simulations }));
    setApprovals(current => [...current, ...copy.approvals]);
    setGeneratedProposals(current => [...current, ...copy.generatedProposals]);
    return id;
  };
  const saveMaster = (collection: SaveMasterCollection, record: MasterRecord) => setMaster(current => {
    const entries = current[collection] as MasterRecord[];
    const exists = entries.some(item => item.id === record.id);
    const updatedEntries = exists ? entries.map(item => item.id === record.id ? record : item) : [...entries, record];
    return { ...current, [collection]: updatedEntries } as MasterData;
  });
  const saveSchool = async (account: Account, network?: Network, omitCommercialIntelligence = false) => {
    const repository = appRepository.current;
    const persisted = repository.saveSchool ? await repository.saveSchool(account, network, omitCommercialIntelligence) : account;
    const accounts = master.accounts.some(item => item.id === persisted.id)
      ? master.accounts.map(item => item.id === persisted.id ? persisted : item)
      : [...master.accounts, persisted];
    const networks = network
      ? master.networks.map(item => item.id === network.id ? network : item)
      : master.networks;
    const nextMaster = { ...master, accounts, networks };
    if (!repository.saveSchool) {
      await repository.save({ opportunities, master: nextMaster, moverNotes });
    }
    setMaster(nextMaster);
  };
  const validateSchoolImport = async (rows: SchoolImportRow[]) => {
    const repository = appRepository.current;
    if (!repository.validateSchoolImport) throw new Error("A importação de escolas exige conexão com o Supabase.");
    return repository.validateSchoolImport(rows);
  };
  const importSchools = async (rows: SchoolImportRow[]) => {
    const repository = appRepository.current;
    if (!repository.importSchools) throw new Error("A importação de escolas exige conexão com o Supabase.");
    const response = await repository.importSchools(rows);
    if (response.result.sucesso) {
      const accounts = response.accounts.map(account => {
        const territory = master.territories.find(item => item.id === account.territoryId);
        const consultant = master.consultants.find(item => item.profileId === account.consultantId || item.id === account.consultantId);
        return { ...account, commercialVertical: territory?.vertical ?? "", manager: consultant?.manager ?? "" };
      });
      setMaster(current => {
        const importedIds = new Set(accounts.map(account => account.id));
        return { ...current, accounts: [...accounts, ...current.accounts.filter(account => !importedIds.has(account.id))] };
      });
    }
    return response.result;
  };
  const validateOpportunityImport = async (rows: OpportunityImportRow[]) => {
    const repository = appRepository.current;
    if (!repository.validateOpportunityImport) throw new Error("A importação de oportunidades exige conexão com o Supabase.");
    return repository.validateOpportunityImport(rows);
  };
  const importOpportunities = async (rows: OpportunityImportRow[], filename: string) => {
    const repository = appRepository.current;
    if (!repository.importOpportunities) throw new Error("A importação de oportunidades exige conexão com o Supabase.");
    const result = await repository.importOpportunities(rows, filename);
    if (result.sucesso) {
      const refreshed = await repository.load();
      if (refreshed) {
        setOpportunities(refreshed.opportunities);
        setMaster(normalizeMasterData(refreshed.master));
        setMoverNotes(refreshed.moverNotes);
      }
    }
    return result;
  };
  const validateNetworkImport = async (rows: NetworkImportRow[]) => {
    const repository = appRepository.current;
    if (!repository.validateNetworkImport) throw new Error("A importação de redes exige conexão com o Supabase.");
    return repository.validateNetworkImport(rows);
  };
  const importNetworks = async (rows: NetworkImportRow[]) => {
    const repository = appRepository.current;
    if (!repository.importNetworks) throw new Error("A importação de redes exige conexão com o Supabase.");
    const response = await repository.importNetworks(rows);
    if (response.result.sucesso) setMaster(current => ({ ...current, networks: response.networks }));
    return response.result;
  };
  const inactivateSchool = async (id: string) => {
    const account = master.accounts.find(item => item.id === id);
    if (!account) throw new Error("Escola não encontrada.");
    if (account.archivedAt || account.accountStatus === "Cliente Inativo") return;
    const repository = appRepository.current;
    const persisted = repository.inactivateSchool
      ? await repository.inactivateSchool(id)
      : { ...account, accountStatus: "Cliente Inativo" as const, updatedAt: new Date().toISOString() };
    const accounts = master.accounts.map(item => item.id === id ? { ...item, ...persisted } : item);
    const nextMaster = { ...master, accounts };
    if (!repository.inactivateSchool) await repository.save({ opportunities, master: nextMaster, moverNotes });
    setMaster(nextMaster);
  };
  const saveTerritory = async (input: TerritoryInput) => {
    const repository = appRepository.current;
    const region = master.commercialRegions.find(item => item.id === input.regionId);
    const vertical = master.businessVerticals.find(item => item.id === input.verticalId);
    const persisted = repository.saveTerritory
      ? await repository.saveTerritory(input)
      : {
          id: input.id ?? crypto.randomUUID(),
          code: input.code.trim(),
          name: input.name.trim(),
          regionId: input.regionId,
          regional: region?.name ?? "",
          verticalId: input.verticalId,
          vertical: vertical?.name ?? "",
        };
    const territories = master.territories.some(item => item.id === persisted.id)
      ? master.territories.map(item => item.id === persisted.id ? persisted : item)
      : [...master.territories, persisted];
    const nextMaster = { ...master, territories };
    if (!repository.saveTerritory) await repository.save({ opportunities, master: nextMaster, moverNotes });
    setMaster(nextMaster);
  };
  const saveNetwork = async (input: NetworkInput) => {
    const repository = appRepository.current;
    const persisted = repository.saveNetwork
      ? await repository.saveNetwork(input)
      : { ...input, id: input.id ?? crypto.randomUUID() } as Network;
    const networks = master.networks.some(item => item.id === persisted.id)
      ? master.networks.map(item => item.id === persisted.id ? persisted : item)
      : [...master.networks, persisted];
    const nextMaster = { ...master, networks };
    if (!repository.saveNetwork) await repository.save({ opportunities, master: nextMaster, moverNotes });
    setMaster(nextMaster);
  };
  const saveManagedUser = async (input: ManagedUserInput) => {
    const repository = appRepository.current;
    const territory = master.territories.find(item => item.id === input.territoryId);
    const role = master.accessRoles.find(item => item.code === input.accessRoleCode);
    const manager = master.userProfiles.find(item => item.id === input.managerId);
    const director = master.userProfiles.find(item => item.id === input.directorId);
    const prior = input.id ? master.userProfiles.find(item => item.id === input.id) : undefined;
    const persisted = repository.saveManagedUser
      ? await repository.saveManagedUser(input)
      : {
          ...prior,
          id: input.id ?? crypto.randomUUID(), name: input.name.trim(), email: input.email.trim().toLowerCase(), phone: input.phone.trim(),
          active: input.status !== "Inativo", status: input.status, avatarUrl: input.avatarUrl.trim(), accessRoleCode: input.accessRoleCode,
          accessRoleName: role?.name ?? "", employeeCode: input.employeeCode.trim(), jobTitle: input.jobTitle.trim(), managerId: input.managerId,
          managerName: manager?.name ?? "", directorId: input.directorId, directorName: director?.name ?? "", territoryId: input.territoryId,
          territoryCode: territory?.code ?? "", territoryName: territory?.name ?? "", regional: territory?.regional ?? "", vertical: territory?.vertical ?? "",
          updatedAt: new Date().toISOString(), recordVersion: (prior?.recordVersion ?? 0) + 1,
        } as UserProfileSummary;
    const userProfiles = master.userProfiles.some(item => item.id === persisted.id)
      ? master.userProfiles.map(item => item.id === persisted.id ? persisted : item)
      : [...master.userProfiles, persisted];
    const consultants = userProfiles.map(managedUserToConsultant).filter((item): item is Consultant => Boolean(item));
    const nextMaster = { ...master, userProfiles, consultants };
    if (!repository.saveManagedUser) await repository.save({ opportunities, master: nextMaster, moverNotes });
    setMaster(nextMaster);
    return persisted;
  };
  const resetManagedUserPassword = async (userId: string, password: string) => {
    const repository = appRepository.current;
    if (repository.resetManagedUserPassword) await repository.resetManagedUserPassword(userId, password);
  };
  const saveAccessRole = async (input: AccessRoleInput) => {
    const repository = appRepository.current;
    const persisted = repository.saveAccessRole ? await repository.saveAccessRole(input) : { code: input.code, name: input.name, rank: input.rank, description: input.description };
    const accessRoles = master.accessRoles.some(item => item.code === persisted.code)
      ? master.accessRoles.map(item => item.code === persisted.code ? persisted : item)
      : [...master.accessRoles, persisted];
    const nextMaster = { ...master, accessRoles };
    if (!repository.saveAccessRole) await repository.save({ opportunities, master: nextMaster, moverNotes });
    setMaster(nextMaster);
    return persisted;
  };
  const saveBusinessVertical = async (input: BusinessVerticalInput) => {
    const repository = appRepository.current;
    const persisted = repository.saveBusinessVertical ? await repository.saveBusinessVertical(input) : { id: input.id ?? crypto.randomUUID(), name: input.name };
    const businessVerticals = master.businessVerticals.some(item => item.id === persisted.id) ? master.businessVerticals.map(item => item.id === persisted.id ? persisted : item) : [...master.businessVerticals, persisted];
    const nextMaster = { ...master, businessVerticals };
    if (!repository.saveBusinessVertical) await repository.save({ opportunities, master: nextMaster, moverNotes });
    setMaster(nextMaster);
    return persisted;
  };
  const saveCommercialRegion = async (input: CommercialRegionInput) => {
    const repository = appRepository.current;
    const persisted = repository.saveCommercialRegion ? await repository.saveCommercialRegion(input) : { id: input.id ?? crypto.randomUUID(), name: input.name };
    const commercialRegions = master.commercialRegions.some(item => item.id === persisted.id) ? master.commercialRegions.map(item => item.id === persisted.id ? persisted : item) : [...master.commercialRegions, persisted];
    const nextMaster = { ...master, commercialRegions };
    if (!repository.saveCommercialRegion) await repository.save({ opportunities, master: nextMaster, moverNotes });
    setMaster(nextMaster);
    return persisted;
  };
  const setMoverNote = (opportunityId: string, field: string, value: string) => setMoverNotes(current => ({ ...current, [`${opportunityId}:${field}`]: value }));
  const content = loginPage || initialization.status === "ready"
    ? children
    : <CrmInitializationScreen state={initialization} />;
  return <OpportunityContext.Provider value={{ opportunities, loadPipelinePage, loadOpportunity, loadOpportunityHistory, loadOpportunityNotes, addOpportunityNote, createOpportunity, updateOpportunity, move, add, createBaseCopy, saveProducts, saveCoreMatrix, saveCommercialContext, saveMoverAnswers, simulations, saveSimulation, parameters, saveParameters: value => { const sanitized = sanitizeCommercialParameters(value); setParameters(sanitized); workflowGateway.current.publishParameters(sanitized); }, approvals, requestApproval, addApprovalComment, decideApproval, generatedProposals, saveGeneratedProposal, activeRole, setActiveRole, master, saveMaster, saveSchool, validateSchoolImport, importSchools, validateOpportunityImport, importOpportunities, validateNetworkImport, importNetworks, inactivateSchool, saveTerritory, saveNetwork, saveManagedUser, resetManagedUserPassword, saveAccessRole, saveBusinessVertical, saveCommercialRegion, moverNotes, setMoverNote }}>{content}</OpportunityContext.Provider>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [profile, setProfile] = useState({ name: "Matheus Silva", email: "matheus.silva@crm.edu.br", initials: "MS" });

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) return;
    void (async () => {
      const userResult = await client.auth.getUser();
      const user = userResult.data.user;
      if (!user) return;
      const profileResult = await (client as any).from("perfis_usuarios")
        .select("nome_completo, email_corporativo")
        .eq("id", user.id)
        .maybeSingle();
      const name = profileResult.data?.nome_completo ?? user.user_metadata?.full_name ?? user.email ?? "Usuário";
      const email = profileResult.data?.email_corporativo ?? user.email ?? "";
      setProfile({ name, email, initials: name.split(/\s+/).filter(Boolean).slice(0, 2).map((part: string) => part[0]).join("").toUpperCase() });
    })();
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setProfileOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen]);

  const toggleSidebar = () => {
    if (!collapsed) setProfileOpen(false);
    setCollapsed(current => !current);
  };
  const signOut = () => {
    setProfileOpen(false);
    const client = getSupabaseBrowserClient();
    if (client) void client.auth.signOut().finally(() => window.location.assign("/login"));
    else router.replace("/login");
  };

  return <div className="app-shell"><aside className={`app-sidebar ${collapsed ? "is-collapsed" : ""}`}><div className="sidebar-top"><div className="brand-mark"><Sparkles size={17} /> <span>CRM Comercial</span></div><button className="sidebar-toggle" onClick={toggleSidebar} aria-label={collapsed ? "Expandir menu" : "Recolher menu"} title={collapsed ? "Expandir menu" : "Recolher menu"}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button></div><nav><Link title="Prospecção" className={pathname.startsWith("/prospeccao-leads") ? "nav-active" : ""} href="/prospeccao-leads"><Target size={17} /> <span>Prospecção</span></Link><Link title="Base" className={pathname.startsWith("/oportunidades") ? "nav-active" : ""} href="/oportunidades"><Database size={17} /> <span>Base</span></Link><Link title="Contas / Escolas" className={pathname.startsWith("/contas-escolas") ? "nav-active" : ""} href="/contas-escolas"><Building2 size={17} /> <span>Contas / Escolas</span></Link><Link title="Gestão de usuários" className={pathname.startsWith("/consultores") ? "nav-active" : ""} href="/consultores"><UserRound size={17} /> <span>Usuários</span></Link></nav><div className="sidebar-profile" ref={profileRef}><button className="profile-trigger" onClick={() => setProfileOpen(open => !open)} aria-label={`Abrir menu do perfil de ${profile.name}`} aria-haspopup="menu" aria-expanded={profileOpen}><span className="profile-avatar">{profile.initials}</span><span className="profile-trigger-copy"><b>{profile.name}</b><small>{profile.email}</small></span><ChevronDown className={profileOpen ? "turned" : ""} size={15} aria-hidden="true" /></button>{profileOpen && <div className="profile-popover" role="menu" aria-label="Menu do perfil"><div className="profile-summary"><span className="profile-avatar profile-avatar-large">{profile.initials}</span><div><b>{profile.name}</b><span>{profile.email}</span></div></div><button className="profile-sign-out" role="menuitem" onClick={signOut}><LogOut size={16} /> Sair</button></div>}</div></aside><main>{children}</main></div>;
}

function relativeUpdatedAt(date: string) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const updated = new Date(date); updated.setHours(0, 0, 0, 0);
  const days = Math.max(0, Math.floor((today.getTime() - updated.getTime()) / 864e5));
  if (days === 0) return "Atualizado hoje";
  return `Atualizado há ${days} ${days === 1 ? "dia" : "dias"}`;
}

function OpportunityCard({ opportunity, dragging, onDragStart, onDragEnd, routeBase }: { opportunity: Opportunity; dragging: boolean; onDragStart: () => void; onDragEnd: () => void; routeBase: string }) {
  const router = useRouter(); const { master } = useOpportunities(); const stage = stages.find(s => s.key === opportunity.stage)!; const school = master.accounts.find(item => item.id === opportunity.accountId); const isNetwork = (school?.networkType ?? "Independente") !== "Independente";
  return <article className={`op-card ${dragging ? "is-dragging" : ""}`} draggable onDragStart={onDragStart} onDragEnd={onDragEnd} onClick={() => router.push(`${routeBase}/${opportunity.id}`)} style={{ "--stage": stage.color } as React.CSSProperties}>
    <div className="card-top"><strong>{opportunity.company}</strong></div>
    <div className="card-school-metrics"><span><Hash size={13} /><div><small>Código SIC</small><b>{school?.sic ?? "Não informado"}</b></div></span><span><Users size={13} /><div><small>Alunos</small><b>{school?.totalStudents ?? opportunity.totalStudents}</b></div></span><span><HeartPulse size={13} /><div><small>Health Score</small><b>{school?.commercialScore ?? opportunity.accountScore}%</b></div></span><span><NetworkIcon size={13} /><div><small>É rede?</small><b>{isNetwork ? "Sim" : "Não"}</b></div></span></div>
    <div className="card-owner"><UserRound size={13} /><span>Proprietário</span><b>{opportunity.owner.name}</b></div>
    <div className="card-footer"><span className="card-relative-update"><Clock3 size={13} />{relativeUpdatedAt(opportunity.updatedAt)}</span><ArrowUpRight size={15} /></div>
  </article>;
}

function OpportunityList({ opportunities, routeBase, hasMore, loading, onScroll }: { opportunities: Opportunity[]; routeBase: string; hasMore: boolean; loading: boolean; onScroll: React.UIEventHandler<HTMLElement> }) {
  const router = useRouter(); const { master } = useOpportunities();
  if (!opportunities.length && !loading) return <section className="opportunity-list-view"><div className="empty-column">Nenhuma oportunidade encontrada.</div></section>;
  return <section className="opportunity-list-view" onScroll={onScroll}><div className="opportunity-list-wrap"><div className="opportunity-list-row opportunity-list-header"><span>Escola</span><span>Código SIC</span><span>Alunos</span><span>Health Score</span><span>É rede?</span><span>Etapa</span><span>Consultor responsável</span><span>Última atualização</span><span /></div>{opportunities.map(opportunity => { const stage = stages.find(item => item.key === opportunity.stage)!; const school = master.accounts.find(item => item.id === opportunity.accountId); const isNetwork = (school?.networkType ?? "Independente") !== "Independente"; return <button className="opportunity-list-row" key={opportunity.id} onClick={() => router.push(`${routeBase}/${opportunity.id}`)}><span className="opportunity-list-school"><b>{school?.schoolName ?? opportunity.schoolName}</b></span><span>{school?.sic ?? "Não informado"}</span><span>{school?.totalStudents ?? opportunity.totalStudents}</span><span>{school?.commercialScore ?? opportunity.accountScore}%</span><span>{isNetwork ? "Sim" : "Não"}</span><span><i className="list-stage" style={{ "--stage": stage.color } as React.CSSProperties}>{stage.label}</i></span><span>{opportunity.owner.name}</span><span>{formatDate(opportunity.updatedAt, true)}</span><span className="list-open" aria-label="Abrir oportunidade"><ArrowUpRight size={16} /></span></button>; })}{loading && <div className="pipeline-page-loader">Carregando oportunidades…</div>}{!loading && hasMore && <div className="pipeline-page-loader">Role para carregar mais</div>}</div></section>;
}

type PipelineFilters = { stage: Stage | ""; consultant: string; territory: string };
const emptyPipelineFilters = (): PipelineFilters => ({ stage: "", consultant: "", territory: "" });

function FilterDrawer({ filters, master, update, apply, clear, close }: { filters: PipelineFilters; master: MasterData; update: <K extends keyof PipelineFilters>(key: K, value: PipelineFilters[K]) => void; apply: () => void; clear: () => void; close: () => void }) {
  return <aside className="filter-drawer" aria-label="Filtros de oportunidades"><header><div><span>Refinar resultados</span><h2>Filtros</h2></div><button onClick={close} aria-label="Fechar filtros"><X size={18} /></button></header><div className="filter-drawer-body"><label>Etapa<select value={filters.stage} onChange={event => update("stage", event.target.value as Stage | "")}><option value="">Todas as etapas</option>{stages.map(stage => <option key={stage.key} value={stage.key}>{stage.label}</option>)}</select></label><label>Consultor responsável<select value={filters.consultant} onChange={event => update("consultant", event.target.value)}><option value="">Todos os consultores</option>{master.consultants.map(consultant => <option key={consultant.id} value={consultant.id}>{consultant.name}</option>)}</select></label><label>Território<select value={filters.territory} onChange={event => update("territory", event.target.value)}><option value="">Todos os territórios</option>{master.territories.map(territory => <option key={territory.id} value={territory.id}>{territory.code} · {territory.name}</option>)}</select></label></div><footer><button className="secondary-button" onClick={clear}>Limpar</button><button className="dark-button" onClick={apply}>Aplicar filtro</button></footer></aside>;
}

type ProspectingStageMoveHandlers = {
  blocked: (blockers: ProspectingBlocker[]) => void;
  mover: (categories: MoverCategory[]) => void;
  confirmation: () => void;
};

const PROSPECTING_BLOCKER_MESSAGES: Record<ProspectingBlocker, string> = {
  next_stage_only: "Avance pela próxima fase. Para manter o processo comercial completo, avance uma etapa por vez. Retornos para fases anteriores continuam permitidos.",
  core_matrix: "Configure a Matriz de Core. Antes de avançar, salve pelo menos um produto Core na aba Produtos desta oportunidade.",
  simulator: "Crie um simulador. Antes de avançar, crie e salve ao menos um simulador para esta oportunidade.",
};
const BASE_TRANSFORMATION_STAGE_MESSAGE = "A transformação em Oportunidade BASE está disponível apenas quando a oportunidade estiver na etapa Contrato Assinado (WON).";

type ErrorNotification = { id: number; message: string };

function useStageErrorNotification() {
  const [notification, setNotification] = useState<ErrorNotification | null>(null);
  const sequence = useRef(0);
  useEffect(() => {
    if (!notification) return;
    const timer = window.setTimeout(() => setNotification(current => current?.id === notification.id ? null : current), 5000);
    return () => window.clearTimeout(timer);
  }, [notification]);
  const showMessage = (message: string) => setNotification({ id: ++sequence.current, message });
  const show = (blockers: ProspectingBlocker[]) => {
    const blocker = blockers[0];
    if (blocker) showMessage(PROSPECTING_BLOCKER_MESSAGES[blocker]);
  };
  return { notification, show, showMessage, close: () => setNotification(null) };
}

function dispatchProspectingStageMove(opportunity: Opportunity, destination: Stage, simulations: SimulationRecord[], handlers: ProspectingStageMoveHandlers) {
  const resolution = resolveProspectingStageMove(opportunity, destination, simulations);
  if (resolution.type === "blocked") handlers.blocked(resolution.blockers);
  else if (resolution.type === "mover") handlers.mover(resolution.moverCategories);
  else if (resolution.type === "confirmation") handlers.confirmation();
}

function createStageChangeConfirmation(opportunity: Opportunity, destination: Stage, move: (id: string, stage: Stage) => void): ConfirmationRequest {
  const destinationLabel = stages.find(item => item.key === destination)?.label ?? destination;
  return { title: "Confirmar mudança de fase", description: `Deseja mover esta oportunidade para “${destinationLabel}”?`, success: `Oportunidade movida para ${destinationLabel}.`, confirm: () => move(opportunity.id, destination) };
}

function OpportunityFormModal({ funnel, opportunity, close, saved }: { funnel: OpportunityFunnel; opportunity?: Opportunity; close: () => void; saved: (opportunity: Opportunity) => void }) {
  const { master, createOpportunity, updateOpportunity } = useOpportunities();
  const [form, setForm] = useState<OpportunityFormInput>({ funnel, accountId: opportunity?.accountId ?? "", territoryId: opportunity?.territoryId ?? "", consultantId: opportunity?.consultantId ?? "", type: opportunity?.type ?? "Nova Venda", title: opportunity?.description ?? "", description: opportunity?.executiveSummary ?? "", value: opportunity?.value ?? 0, nextMeetingAt: opportunity?.nextMeeting ? opportunity.nextMeeting.slice(0, 16) : "", expectedCloseAt: opportunity?.expectedCloseAt ? opportunity.expectedCloseAt.slice(0, 16) : "" });
  const [saving, setSaving] = useState(false); const [error, setError] = useState(""); const [currentUserId, setCurrentUserId] = useState("");
  const set = <K extends keyof OpportunityFormInput>(key: K, value: OpportunityFormInput[K]) => setForm(current => ({ ...current, [key]: value }));
  const currentProfile = master.userProfiles.find(profile => profile.id === currentUserId); const roleCode = currentProfile?.accessRoleCode ?? "";
  useEffect(() => { let alive = true; void getSupabaseBrowserClient()?.auth.getUser().then(({ data }) => { if (alive) setCurrentUserId(data.user?.id ?? ""); }); return () => { alive = false; }; }, []);
  useEffect(() => { if (opportunity || !currentProfile) return; if (roleCode === "consultant") setForm(current => ({ ...current, territoryId: currentProfile.territoryId, consultantId: currentProfile.id })); else if (roleCode === "regional_manager") setForm(current => ({ ...current, territoryId: currentProfile.territoryId })); }, [currentProfile?.id, roleCode, opportunity]);
  const availableOwners = master.consultants.filter(item => item.status === "Ativo" && (roleCode === "consultant" ? item.profileId === currentUserId : roleCode === "regional_manager" ? item.accessRoleCode === "consultant" && item.territoryId === currentProfile?.territoryId : true));
  const submit = async () => { if (!form.accountId || !form.territoryId || !form.consultantId || !form.title.trim() || form.value < 0) { setError("Preencha escola, território, responsável, título, tipo e um valor válido."); return; } setSaving(true); setError(""); try { saved(opportunity ? await updateOpportunity(opportunity.id, form) : await createOpportunity(form)); } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível salvar a oportunidade."); } finally { setSaving(false); } };
  return <div className="modal-backdrop form-backdrop" onMouseDown={close}><section className="step-modal opportunity-form-modal" role="dialog" aria-modal="true" aria-labelledby="opportunity-form-title" onMouseDown={event => event.stopPropagation()}><header><div><span className="mover-transition-eyebrow">OPORTUNIDADE</span><h2 id="opportunity-form-title">{opportunity ? "Editar oportunidade" : "Nova oportunidade"}</h2><p>{opportunity ? "Atualize os dados comerciais. Fase e probabilidade continuam controladas pelo pipeline." : "A nova oportunidade será criada sempre na fase “Não iniciada”."}</p></div><button onClick={close} aria-label="Fechar"><X size={19} /></button></header><div className="step-form-content"><div className="form-grid"><label className="form-field">Escola<select value={form.accountId} disabled={Boolean(opportunity && roleCode !== "admin")} onChange={event => set("accountId", event.target.value)}><option value="">Selecione</option>{master.accounts.filter(account => !account.archivedAt).map(account => <option value={account.id} key={account.id}>{account.schoolName}</option>)}</select></label><label className="form-field">Território<select value={form.territoryId} disabled={roleCode === "consultant" || roleCode === "regional_manager"} onChange={event => { set("territoryId", event.target.value); set("consultantId", ""); }}><option value="">Selecione</option>{master.territories.map(territory => <option value={territory.id} key={territory.id}>{territory.code} — {territory.name}</option>)}</select></label><label className="form-field">Responsável<select value={form.consultantId} disabled={roleCode === "consultant"} onChange={event => set("consultantId", event.target.value)}><option value="">Selecione</option>{availableOwners.map(owner => <option value={owner.profileId} key={owner.profileId}>{owner.name}</option>)}</select></label><label className="form-field">Tipo<select value={form.type} onChange={event => set("type", event.target.value as Opportunity["type"])}>{["Nova Venda","Renovação","Expansão","Cross Sell"].map(type => <option key={type}>{type}</option>)}</select></label><label className="form-field opportunity-form-wide">Título<input value={form.title} onChange={event => set("title", event.target.value)} placeholder="Ex.: Nova Venda — Sistema de Ensino" /></label><label className="form-field">Valor<input type="number" min="0" step="0.01" value={form.value} onChange={event => set("value", Number(event.target.value))} /></label><label className="form-field">Próxima reunião<input type="datetime-local" value={form.nextMeetingAt} onChange={event => set("nextMeetingAt", event.target.value)} /></label><label className="form-field">Previsão de fechamento<input type="datetime-local" value={form.expectedCloseAt} onChange={event => set("expectedCloseAt", event.target.value)} /></label><label className="form-field opportunity-form-wide">Descrição<textarea value={form.description} onChange={event => set("description", event.target.value)} placeholder="Contexto inicial da oportunidade" /></label></div></div>{error && <p className="form-error" role="alert">{error}</p>}<footer><span /><div><button className="secondary-button" onClick={close}>Cancelar</button><button className="dark-button" disabled={saving} onClick={() => void submit()}>{saving ? "Salvando…" : "Salvar oportunidade"}</button></div></footer></section></div>;
}

export function PipelineBoard({ routeBase = "/oportunidades", pageTitle = "Oportunidades" }: { routeBase?: string; pageTitle?: string }) {
  const { loadPipelinePage, move, master, simulations } = useOpportunities(); const [query, setQuery] = useState(""); const [view, setView] = useState<"kanban" | "lista">("kanban"); const [dragged, setDragged] = useState<string | null>(null); const [over, setOver] = useState<Stage | null>(null); const [filtersOpen, setFiltersOpen] = useState(false); const [filters, setFilters] = useState<PipelineFilters>(emptyPipelineFilters); const [draftFilters, setDraftFilters] = useState<PipelineFilters>(emptyPipelineFilters); const [confirmation, setConfirmation] = useState<ConfirmationRequest | null>(null); const [pendingMover, setPendingMover] = useState<PendingMoverTransition | null>(null); const [successMessage, setSuccessMessage] = useState(""); const [importOpen, setImportOpen] = useState(false); const [createOpen, setCreateOpen] = useState(false); const [pipelineError, setPipelineError] = useState(""); const [kanbanPages, setKanbanPages] = useState<Record<string, PipelinePage<Opportunity> & { loading: boolean }>>({}); const [listPage, setListPage] = useState<PipelinePage<Opportunity> & { loading: boolean }>({ items: [], total: 0, hasMore: false, loading: false }); const [kanbanCacheKey, setKanbanCacheKey] = useState(""); const [listCacheKey, setListCacheKey] = useState(""); const kanbanRequest = useRef(0); const listRequest = useRef(0); const stageError = useStageErrorNotification();
  const isProspecting = routeBase === "/prospeccao-leads";
  const funnel: OpportunityFunnel = isProspecting ? "prospeccao" : "base";
  const requestBase = { funnel, query, consultantId: filters.consultant || undefined, territoryId: filters.territory || undefined } satisfies Omit<PipelinePageRequest, "stage" | "cursor" | "limit">;
  const requestKey = pipelinePageKey({ ...requestBase, stage: filters.stage || undefined });
  const refreshPipeline = () => { setPipelineError(""); setKanbanCacheKey(""); setListCacheKey(""); };
  const loadMoreKanban = async (stage: Stage) => {
    const current = kanbanPages[stage];
    if (!current || current.loading || !current.hasMore) return;
    setKanbanPages(pages => ({ ...pages, [stage]: { ...pages[stage]!, loading: true } }));
    try {
      const next = await loadPipelinePage({ ...requestBase, stage, cursor: current.nextCursor, limit: 10 });
      setKanbanPages(pages => ({ ...pages, [stage]: { ...next, items: appendPipelinePageItems(pages[stage]?.items ?? [], next.items), loading: false } }));
    } catch {
      setPipelineError("Não foi possível carregar mais oportunidades. Verifique seu acesso e tente novamente.");
      setKanbanPages(pages => pages[stage] ? { ...pages, [stage]: { ...pages[stage], loading: false } } : pages);
    }
  };
  const loadMoreList = async () => {
    if (listPage.loading || !listPage.hasMore) return;
    setListPage(page => ({ ...page, loading: true }));
    try {
      const next = await loadPipelinePage({ ...requestBase, stage: filters.stage || undefined, cursor: listPage.nextCursor, limit: 50 });
      setListPage(page => ({ ...next, items: appendPipelinePageItems(page.items, next.items), loading: false }));
    } catch {
      setPipelineError("Não foi possível carregar mais oportunidades. Verifique seu acesso e tente novamente.");
      setListPage(page => ({ ...page, loading: false }));
    }
  };
  useEffect(() => {
    if (view !== "kanban" || kanbanCacheKey === requestKey) return;
    const generation = ++kanbanRequest.current; const targetStages = filters.stage ? stages.filter(stage => stage.key === filters.stage) : stages;
    const timer = window.setTimeout(() => {
      setPipelineError(""); setKanbanPages(Object.fromEntries(targetStages.map(stage => [stage.key, { items: [], total: 0, hasMore: false, loading: true }])));
      void Promise.all(targetStages.map(async stage => [stage.key, await loadPipelinePage({ ...requestBase, stage: stage.key, limit: 10 })] as const)).then(results => {
        if (generation !== kanbanRequest.current) return;
        setKanbanPages(Object.fromEntries(results.map(([stage, page]) => [stage, { ...page, loading: false }]))); setKanbanCacheKey(requestKey);
      }).catch(() => { if (generation === kanbanRequest.current) { setPipelineError("Não foi possível carregar as oportunidades. Verifique seu acesso e tente novamente."); setKanbanPages(pages => Object.fromEntries(Object.entries(pages).map(([stage, page]) => [stage, { ...page, loading: false }]))); } });
    }, query.trim() ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [view, requestKey, kanbanCacheKey]);
  useEffect(() => {
    if (view !== "lista" || listCacheKey === requestKey) return;
    const generation = ++listRequest.current;
    const timer = window.setTimeout(() => {
      setPipelineError(""); setListPage({ items: [], total: 0, hasMore: false, loading: true });
      void loadPipelinePage({ ...requestBase, stage: filters.stage || undefined, limit: 50 }).then(page => {
        if (generation === listRequest.current) { setListPage({ ...page, loading: false }); setListCacheKey(requestKey); }
      }).catch(() => { if (generation === listRequest.current) { setPipelineError("Não foi possível carregar as oportunidades. Verifique seu acesso e tente novamente."); setListPage(page => ({ ...page, loading: false })); } });
    }, query.trim() ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [view, requestKey, listCacheKey]);
  const hasFilters = Boolean(filters.stage || filters.consultant || filters.territory); const openFilters = () => { setDraftFilters(filters); setFiltersOpen(true); }; const updateDraft = <K extends keyof PipelineFilters>(key: K, value: PipelineFilters[K]) => setDraftFilters(current => ({ ...current, [key]: value })); const applyFilters = () => { setFilters(draftFilters); setFiltersOpen(false); }; const clearFilters = () => { const empty = emptyPipelineFilters(); setFilters(empty); setDraftFilters(empty); };
  const announce = (message: string) => { setSuccessMessage(message); window.setTimeout(() => setSuccessMessage(""), 3600); };
  const requestStageMove = (opportunity: Opportunity, destination: Stage) => {
    if (isProspecting) {
      dispatchProspectingStageMove(opportunity, destination, simulations[opportunity.id] ?? [], {
        blocked: stageError.show,
        mover: sections => setPendingMover({ opportunity, destination, sections }),
        confirmation: () => setConfirmation({ ...createStageChangeConfirmation(opportunity, destination, move), confirm: () => { move(opportunity.id, destination); refreshPipeline(); } }),
      });
      return;
    }
    if (destination !== opportunity.stage) { move(opportunity.id, destination); refreshPipeline(); }
  };
  const closeConfirmation = () => { confirmation?.cancel?.(); setConfirmation(null); };
  const confirmAction = () => { if (!confirmation) return; confirmation.confirm(); announce(confirmation.success); setConfirmation(null); };
  const completeMoverTransition = (answers: Record<string, string>) => { if (!pendingMover) return; const destinationLabel = stages.find(item => item.key === pendingMover.destination)?.label ?? pendingMover.destination; move(pendingMover.opportunity.id, pendingMover.destination, answers); refreshPipeline(); setPendingMover(null); announce(`Oportunidade movida para ${destinationLabel}.`); };
  return <Shell><section className={`pipeline-page ${filtersOpen ? "filters-open" : ""}`}><header className="pipeline-header"><div className="pipeline-topline"><div className="pipeline-heading"><h1>{pageTitle}</h1><p>Pipeline comercial · Q2 2026</p></div><div className="header-actions pipeline-actions"><label className="search"><Search size={15} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar oportunidades..." /></label><div className="filter-control"><button className={`secondary-button filter-button ${hasFilters ? "has-filters" : ""}`} onClick={openFilters} aria-expanded={filtersOpen}><SlidersHorizontal size={15} /> Filtros{hasFilters && <i />}</button></div><div className="view-toggle" aria-label="Visualização atual"><button className={view === "kanban" ? "active" : ""} onClick={() => setView("kanban")} aria-label="Visualização Kanban" aria-pressed={view === "kanban"}><LayoutGrid size={15} /></button><button className={view === "lista" ? "active" : ""} onClick={() => setView("lista")} aria-label="Visualização em lista" aria-pressed={view === "lista"}><List size={15} /></button></div>{master.canManageMasterData && <button className="secondary-button" onClick={() => setImportOpen(true)}><FileSpreadsheet size={15} /> Importar oportunidades</button>}<button className="dark-button" onClick={() => setCreateOpen(true)}><Plus size={15} /> Nova oportunidade</button></div></div></header>
    {pipelineError && <div className="pipeline-load-error" role="alert"><span>{pipelineError}</span><button className="secondary-button" onClick={refreshPipeline}><RefreshCw size={14} /> Tentar novamente</button></div>}
    {view === "kanban" ? <section className="kanban">{stages.map(stage => { const page = kanbanPages[stage.key] ?? { items: [], total: 0, hasMore: false, loading: false }; const isStageFiltered = Boolean(filters.stage && filters.stage !== stage.key); return <div className={`kanban-column ${over === stage.key ? "drop-target" : ""}`} key={stage.key} onDragOver={e => { e.preventDefault(); setOver(stage.key); }} onDragLeave={e => { if (e.currentTarget === e.target) setOver(null); }} onDrop={() => { const opportunity = Object.values(kanbanPages).flatMap(current => current.items).find(item => item.id === dragged); if (opportunity) requestStageMove(opportunity, stage.key); setDragged(null); setOver(null); }}><div className="column-head"><div><i style={{ background: stage.color }} /><b>{stage.label}</b></div><em>{isStageFiltered ? 0 : page.total}</em></div><div className="cards" onScroll={event => { const element = event.currentTarget; if (element.scrollHeight - element.scrollTop - element.clientHeight < 160) void loadMoreKanban(stage.key); }}>{page.items.length ? page.items.map(item => <OpportunityCard key={item.id} opportunity={item} routeBase={routeBase} dragging={dragged === item.id} onDragStart={() => setDragged(item.id)} onDragEnd={() => { setDragged(null); setOver(null); }} />) : <div className="empty-column">{page.loading ? "Carregando…" : over === stage.key ? "Solte aqui" : "Sem oportunidades"}</div>}{page.loading && page.items.length > 0 && <div className="pipeline-page-loader">Carregando…</div>}</div></div>; })}</section> : <OpportunityList opportunities={listPage.items} routeBase={routeBase} hasMore={listPage.hasMore} loading={listPage.loading} onScroll={event => { const element = event.currentTarget; if (element.scrollHeight - element.scrollTop - element.clientHeight < 160) void loadMoreList(); }} />}
  </section>{createOpen && <OpportunityFormModal funnel={funnel} close={() => setCreateOpen(false)} saved={opportunity => { setCreateOpen(false); refreshPipeline(); window.location.assign(`${routeBase}/${opportunity.id}`); }} />}{filtersOpen && <FilterDrawer filters={draftFilters} master={master} update={updateDraft} apply={applyFilters} clear={clearFilters} close={() => setFiltersOpen(false)} />}{importOpen && <OpportunityImportModal close={() => setImportOpen(false)} />}{confirmation && <ConfirmationModal request={confirmation} close={closeConfirmation} confirm={confirmAction} />}{pendingMover && <MoverTransitionModal key={`${pendingMover.opportunity.id}:${pendingMover.destination}`} transition={pendingMover} close={() => setPendingMover(null)} confirm={completeMoverTransition} />}{stageError.notification && <NotificationToast key={stageError.notification.id} variant="error" message={stageError.notification.message} onClose={stageError.close} />}{successMessage && <NotificationToast variant="success" message={successMessage} onClose={() => setSuccessMessage("")} />}</Shell>;
}
function makeProposals(opportunity: Opportunity): Proposal[] { const now = new Date(); const iso = (offset: number) => new Date(now.getTime() + offset * 864e5).toISOString(); return [{ id: "p2", titulo: "Proposta comercial — v2", versao: 2, valor: opportunity.value, validade: iso(15), status: "Enviada", autor: opportunity.owner.name, createdAt: iso(-3), servicos: [{ nome: "Implantação da plataforma", valor: opportunity.value * .45 }, { nome: "Treinamento e onboarding", valor: opportunity.value * .15 }, { nome: "Licença anual Enterprise", valor: opportunity.value * .4 }], formaPagamento: "3x sem juros no cartão corporativo ou boleto 30/60/90", condicoesPagamento: "Primeira parcela na assinatura do contrato.", aprovacao: { status: "Aprovada", aprovadoPor: opportunity.owner.name, aprovadoEm: iso(-2) }, dataInicioProjeto: iso(10), dataFimPrevista: iso(100), assinante: { nome: opportunity.contact.name, cargo: opportunity.contact.role, email: "contato@empresa.com" }, escopo: ["Implantação em até 60 dias", "Integração com ERP existente", "Migração de dados históricos", "Suporte dedicado 8x5"], observacoes: "Proposta preparada com base nas conversas realizadas." }, { id: "p1", titulo: "Proposta comercial — v1", versao: 1, valor: opportunity.value * .92, validade: iso(-2), status: "Rascunho", autor: opportunity.owner.name, createdAt: iso(-12), servicos: [{ nome: "Implantação inicial", valor: opportunity.value * .6 }, { nome: "Licença anual", valor: opportunity.value * .3 }], formaPagamento: "À vista com 5% de desconto ou 2x no boleto", aprovacao: { status: "Pendente" }, assinante: { nome: opportunity.contact.name, cargo: opportunity.contact.role } }]; }

function StatusChip({ status }: { status: Proposal["status"] }) { return <span className={`proposal-status ${status.toLowerCase()}`}>{status}</span>; }

function ProposalModal({ proposal, close }: { proposal: Proposal; close: () => void }) { return <div className="modal-backdrop" onMouseDown={close}><section className="proposal-modal" onMouseDown={e => e.stopPropagation()}><header><div className="icon-tile"><FileText size={22} /></div><div><h2>{proposal.titulo}</h2><StatusChip status={proposal.status} /><p>Versão {proposal.versao}</p></div><button onClick={close}><X size={20} /></button></header><div className="modal-content"><InfoBlock title="Resumo"><div className="summary-grid"><b>{formatCurrency(proposal.valor)}</b><span>Válida até {formatDate(proposal.validade)}</span><span>Por {proposal.autor}</span><span>Criada em {formatDate(proposal.createdAt)}</span></div></InfoBlock><InfoBlock title="Serviços contratados">{proposal.servicos.map(service => <div className="service" key={service.nome}><span><b>{service.nome}</b>{service.descricao && <small>{service.descricao}</small>}</span><b>{formatCurrency(service.valor)}</b></div>)}<div className="service total"><b>Total</b><b>{formatCurrency(proposal.valor)}</b></div></InfoBlock><InfoBlock title="Forma de pagamento"><b>{proposal.formaPagamento}</b><p>{proposal.condicoesPagamento}</p></InfoBlock>{proposal.escopo && <InfoBlock title="Escopo incluído"><div className="scope">{proposal.escopo.map(item => <span key={item}><CheckCircle2 size={15} />{item}</span>)}</div></InfoBlock>}<InfoBlock title="Aprovação interna"><div className={`approval ${proposal.aprovacao.status.toLowerCase()}`}>{proposal.aprovacao.status} {proposal.aprovacao.aprovadoPor && `por ${proposal.aprovacao.aprovadoPor}`}</div></InfoBlock></div></section></div>; }
function InfoBlock({ title, children }: { title: string; children: React.ReactNode }) { return <section className="info-block"><h4>{title}</h4>{children}</section>; }

const cloneCoreRows = (rows: OpportunityCoreRow[]) => rows.map(row => ({ ...row, discounts: [...row.discounts] }));

function CoreMatrixModal({ rows, years, parameters, changed, mode, onRowChange, onCancel, onSave }: { rows: OpportunityCoreRow[]; years: number; parameters: CommercialParameters; changed: boolean; mode: "add" | "edit"; onRowChange: (id: string, changes: Partial<OpportunityCoreRow>) => void; onCancel: () => void; onSave: () => void }) {
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const hasSelectedCore = rows.some(row => row.coreProductId);
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onCancel(); return; }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable.at(-1)!;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, []);
  return <div className="core-matrix-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onCancel(); }}>
    <section ref={dialogRef} className="core-matrix-modal" role="dialog" aria-modal="true" aria-labelledby="core-matrix-modal-title" aria-describedby="core-matrix-modal-description" onMouseDown={event => event.stopPropagation()}>
      <header className="core-matrix-modal-header">
        <div><span>PRODUTOS DA OPORTUNIDADE</span><h2 id="core-matrix-modal-title">{mode === "add" ? "Adicionar produto Core" : "Editar Matriz de Core"}</h2><p id="core-matrix-modal-description">Configure os produtos, alunos, disciplinas e descontos por série.</p></div>
        <button ref={closeButtonRef} className="icon-button" onClick={onCancel} aria-label="Fechar Matriz de Core"><X size={18} /></button>
      </header>
      <main className="core-matrix-modal-body" tabIndex={0} aria-label="Configuração da Matriz de Core">
        <CoreMatrix rows={rows} years={years} parameters={parameters} subtitle="Base compartilhada com todas as simulações desta oportunidade." onRowChange={onRowChange} />
      </main>
      <footer className="core-matrix-modal-footer">
        <small className={!hasSelectedCore ? "validation" : ""}>{hasSelectedCore ? changed ? "Existem alterações ainda não salvas." : "Faça uma alteração para habilitar o salvamento." : "Selecione pelo menos um produto Core para salvar."}</small>
        <button className="secondary-button" onClick={onCancel}>Cancelar</button>
        <button className="dark-button" disabled={!changed || !hasSelectedCore} onClick={onSave}>Salvar alterações</button>
      </footer>
    </section>
  </div>;
}

function ProductsPanel({ opportunity, requestConfirmation }: { opportunity: Opportunity; requestConfirmation: (request: ConfirmationRequest) => void }) {
  const { saveCoreMatrix, parameters, master, simulations } = useOpportunities();
  const account = master.accounts.find(item => item.id === opportunity.accountId);
  const matrix = opportunity.coreMatrix ?? createInitialOpportunityCoreMatrix(opportunity, account, simulations[opportunity.id] ?? [], parameters, opportunity.updatedAt);
  const [coreDraft, setCoreDraft] = useState<OpportunityCoreRow[]>(() => cloneCoreRows(matrix.rows));
  const [matrixModalOpen, setMatrixModalOpen] = useState(false);
  useEffect(() => setCoreDraft(cloneCoreRows(matrix.rows)), [matrix.updatedAt]);
  const coreChanged = JSON.stringify(coreDraft) !== JSON.stringify(matrix.rows);
  const updateCoreRow = (id: string, changes: Partial<OpportunityCoreRow>) => setCoreDraft(rows => rows.map(row => row.id === id ? { ...row, ...changes } : row));
  const hasCoreConfiguration = matrix.rows.some(row => row.coreProductId);
  const configuredRows = matrix.rows.filter(row => row.coreProductId);
  const configuredStudents = configuredRows.reduce((total, row) => total + row.students, 0);
  const configuredProductNames = [...new Set(configuredRows.map(row => parameters.products[row.coreProductId]?.name ?? row.coreProductId))];
  const openMatrix = () => { setCoreDraft(cloneCoreRows(matrix.rows)); setMatrixModalOpen(true); };
  const closeMatrix = () => { setCoreDraft(cloneCoreRows(matrix.rows)); setMatrixModalOpen(false); };
  const saveMatrix = () => {
    if (!coreDraft.some(row => row.coreProductId)) return;
    saveCoreMatrix(opportunity.id, coreDraft);
    setMatrixModalOpen(false);
  };
  const requestCoreDeletion = () => requestConfirmation({
    title: "Excluir Matriz de Core",
    description: "Esta ação removerá os produtos Core e os descontos de todas as séries e sincronizará a alteração com as simulações. A base de alunos, os complementares e os extras serão preservados.",
    success: "Matriz de Core excluída com sucesso.",
    confirm: () => {
      const clearedRows = matrix.rows.map(row => ({ ...row, coreProductId: "", disciplines: 1, discounts: Array.from({ length: 10 }, () => 0) }));
      saveCoreMatrix(opportunity.id, clearedRows);
      setCoreDraft(cloneCoreRows(clearedRows));
      setMatrixModalOpen(false);
    },
  });
  const years = Math.max(1, Math.min(10, Math.round(opportunity.contractYears ?? simulations[opportunity.id]?.at(-1)?.form.years ?? 3)));
  return <div className="products-content">
    <div className="section-heading products-page-heading"><div><h2>Produtos da oportunidade</h2><p>Gerencie a Matriz de Core vinculada a esta negociação.</p></div></div>
    <section className="products-core-section">
      {!hasCoreConfiguration && <button className="secondary-button product-add-core" onClick={openMatrix}><Plus size={15} /> Adicionar produto</button>}
      {hasCoreConfiguration && <article className="core-product-card">
        <header><span className="core-product-icon"><Package size={19} /></span><div><b>Matriz de Core</b><small>Configuração ativa e sincronizada</small></div><span className="core-product-status">Configurada</span></header>
        <dl>
          <div><dt>Séries configuradas</dt><dd>{configuredRows.length} de {matrix.rows.length}</dd></div>
          <div><dt>Total de alunos</dt><dd>{configuredStudents.toLocaleString("pt-BR")}</dd></div>
          <div><dt>Produtos Core</dt><dd>{configuredProductNames.join(", ")}</dd></div>
          <div><dt>Duração do contrato</dt><dd>{years} {years === 1 ? "ano" : "anos"}</dd></div>
          <div><dt>Última atualização</dt><dd>{new Date(matrix.updatedAt).toLocaleString("pt-BR")}</dd></div>
        </dl>
        <footer><button className="secondary-button" onClick={openMatrix}><Pencil size={14} /> Editar</button><button className="danger-ghost-button" onClick={requestCoreDeletion}><Trash2 size={14} /> Excluir</button></footer>
      </article>}
    </section>
    {matrixModalOpen && <CoreMatrixModal rows={coreDraft} years={years} parameters={parameters} changed={coreChanged} mode={hasCoreConfiguration ? "edit" : "add"} onRowChange={updateCoreRow} onCancel={closeMatrix} onSave={saveMatrix} />}
  </div>;
}

type OpportunityContentTab = "Histórico" | "Produtos" | "Simulador" | "Contrato" | "Notas" | "Resumo Executivo";
const OPPORTUNITY_CONTENT_TABS: OpportunityContentTab[] = ["Histórico", "Produtos", "Simulador", "Contrato", "Notas", "Resumo Executivo"];
type ConfirmationRequest = { title: string; description: string; success: string; confirm: () => void; cancel?: () => void };

function DetailTabs({ opportunity, tab, requestConfirmation }: { opportunity: Opportunity; tab: OpportunityContentTab; requestConfirmation: (request: ConfirmationRequest) => void }) { const { simulations, saveSimulation, saveCommercialContext, master, parameters, saveParameters, approvals, requestApproval, addApprovalComment, decideApproval, generatedProposals, saveGeneratedProposal, activeRole, setActiveRole } = useOpportunities(); const [proposals, setProposals] = useState(() => makeProposals(opportunity)); const [selected, setSelected] = useState<Proposal | null>(null); const [generating, setGenerating] = useState(false); const [summary, setSummary] = useState(false);
  const newProposal = () => { const v = Math.max(0, ...proposals.map(p => p.versao)) + 1; setProposals(items => [{ id: `new-${v}`, titulo: `Proposta comercial — v${v}`, versao: v, valor: opportunity.value, validade: new Date(Date.now() + 30 * 864e5).toISOString(), status: "Rascunho", autor: opportunity.owner.name, createdAt: new Date().toISOString(), servicos: [{ nome: "Escopo a definir", valor: opportunity.value }], formaPagamento: "A definir", aprovacao: { status: "Pendente" }, assinante: { nome: opportunity.contact.name, cargo: opportunity.contact.role } }, ...items]); };
  const generate = () => { setGenerating(true); setTimeout(() => { setGenerating(false); setSummary(true); }, 4200); };
  const requestSummary = () => requestConfirmation({ title: "Gerar resumo executivo", description: "Deseja iniciar a geração de um novo resumo executivo?", success: "Geração do resumo iniciada.", confirm: generate });
  return <section className="detail-main"><div className="tab-content">{tab === "Histórico" && <Timeline opportunityId={opportunity.id} />}{tab === "Produtos" && <ProductsPanel opportunity={opportunity} requestConfirmation={requestConfirmation} />}{tab === "Simulador" && <SimulatorPanel opportunity={opportunity} account={master.accounts.find(account => account.id === opportunity.accountId)} simulations={simulations[opportunity.id] ?? []} save={saveSimulation} parameters={parameters} saveParameters={saveParameters} approvals={approvals} requestApproval={requestApproval} addApprovalComment={addApprovalComment} decideApproval={decideApproval} proposals={generatedProposals} saveProposal={saveGeneratedProposal} activeRole={activeRole} setActiveRole={setActiveRole} saveCommercialContext={saveCommercialContext} />}{tab === "Contrato" && <EmptyState icon={<FileText />} title="Nenhum contrato vinculado" text="Quando esta oportunidade avançar para Contrato Assinado, os documentos aparecerão aqui." button="Vincular contrato" />}{tab === "Notas" && <OpportunityNotes opportunityId={opportunity.id} />}{tab === "Resumo Executivo" && <div><div className="section-heading"><div><h2>Resumo Executivo</h2><p>Gere uma síntese executiva atualizada com base no contexto, reuniões e dados desta oportunidade.</p></div><button className="primary-button" onClick={requestSummary}><Sparkles size={15} /> Gerar Resumo Executivo</button></div>{summary ? <article className="generated-summary"><Sparkles size={19} /><div><b>Resumo Executivo</b><p>Gerado agora · por {opportunity.owner.name} · GPT-4o</p></div><ArrowUpRight size={17} /></article> : <EmptyState icon={<Sparkles />} title="Nenhum resumo gerado ainda" text="Clique em 'Gerar Resumo Executivo' para criar a primeira versão com IA." />}</div>}</div>{selected && <ProposalModal proposal={selected} close={() => setSelected(null)} />}{generating && <SummaryProgressModal />}</section>;
}

function readableHistoryValue(value: unknown) { if (value == null || value === "") return "—"; if (typeof value === "object") return JSON.stringify(value, null, 2); return String(value); }
function Timeline({ opportunityId }: { opportunityId: string }) {
  const { loadOpportunityHistory } = useOpportunities();
  const [page, setPage] = useState<OpportunityHistoryPage>({ items: [], total: 0, hasMore: false });
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const load = async (more = false) => { setLoading(true); setError(""); try { const next = await loadOpportunityHistory(opportunityId, more ? page.nextCursor : undefined); setPage(current => more ? { ...next, items: [...current.items, ...next.items] } : next); } catch { setError("Não foi possível carregar o histórico."); } finally { setLoading(false); } };
  useEffect(() => { void load(); }, [opportunityId]);
  return <div className="timeline"><h2>Histórico de atividades</h2>{error && <div className="inline-data-error">{error}<button onClick={() => void load()}>Tentar novamente</button></div>}{!loading && !error && page.items.length === 0 && <EmptyState icon={<Clock3 />} title="Nenhuma atividade registrada" text="O histórico comercial começa a partir da implantação desta funcionalidade." />}{page.items.map(event => <article key={event.id}><i /><header><b>{event.authorName}</b><time>{new Date(event.occurredAt).toLocaleString("pt-BR")}</time></header><strong>{event.actionName}</strong><p>{event.description}</p>{event.changes.length > 0 && <details className="history-changes"><summary>Ver alterações ({event.changes.length})</summary><div>{event.changes.map(change => <section key={change.campo}><b>{change.rotulo}</b><span><small>Antes</small><pre>{readableHistoryValue(change.antes)}</pre></span><span><small>Depois</small><pre>{readableHistoryValue(change.depois)}</pre></span></section>)}</div></details>}</article>)}{loading && <p className="timeline-loading">Carregando…</p>}{page.hasMore && !loading && <button className="secondary-button timeline-more" onClick={() => void load(true)}>Carregar mais</button>}</div>;
}

function OpportunityNotes({ opportunityId }: { opportunityId: string }) {
  const { loadOpportunityNotes, addOpportunityNote } = useOpportunities(); const [notes, setNotes] = useState<OpportunityNote[]>([]); const [note, setNote] = useState(""); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const refresh = async () => { setLoading(true); setError(""); try { setNotes(await loadOpportunityNotes(opportunityId)); } catch { setError("Não foi possível carregar as notas."); } finally { setLoading(false); } };
  useEffect(() => { void refresh(); }, [opportunityId]);
  const add = async () => { if (!note.trim() || saving) return; setSaving(true); setError(""); try { const created = await addOpportunityNote(opportunityId, note.trim()); setNotes(current => [created, ...current]); setNote(""); } catch { setError("Não foi possível adicionar a nota."); } finally { setSaving(false); } };
  return <div className="notes"><div className="note-composer"><textarea value={note} maxLength={5000} onChange={event => setNote(event.target.value)} placeholder="Escreva uma nota sobre esta oportunidade..." /><button className="dark-button" disabled={!note.trim() || saving} onClick={() => void add()}><Plus size={14} /> {saving ? "Salvando…" : "Adicionar nota"}</button></div>{error && <div className="inline-data-error">{error}<button onClick={() => void refresh()}>Tentar novamente</button></div>}{loading && <p>Carregando notas…</p>}{!loading && notes.length === 0 && <EmptyState icon={<FileText />} title="Nenhuma nota adicionada" text="Use o campo acima para registrar a primeira nota desta oportunidade." />}{notes.map(item => <article className="note" key={item.id}><span className="avatar">{item.authorName.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase()}</span><div><b>{item.authorName}</b><small>{new Date(item.createdAt).toLocaleString("pt-BR")}</small><p>{item.content}</p></div></article>)}</div>;
}
function EmptyState({ icon, title, text, button }: { icon: React.ReactNode; title: string; text: string; button?: string }) { return <div className="empty-state"><div className="icon-tile">{icon}</div><b>{title}</b><p>{text}</p>{button && <button className="secondary-button"><Plus size={14} /> {button}</button>}</div>; }
function SummaryProgressModal() { const [step, setStep] = useState(0); const labels = ["Buscando dados no CRM", "Analisando reuniões anteriores", "Encontrando stakeholders", "Analisando empresa", "Construindo contexto", "Preparando resumo executivo"]; useEffect(() => { const id = setInterval(() => setStep(s => Math.min(s + 1, 5)), 700); return () => clearInterval(id); }, []); return <div className="modal-backdrop"><section className="progress-modal"><Sparkles /><h2>Resumo em andamento</h2><p>Estamos consolidando o contexto da oportunidade.</p>{labels.map((label, index) => <div className={index <= step ? "done" : ""} key={label}>{index < step ? <Check size={14} /> : <i />}{label}</div>)}</section></div>; }

function ConfirmationModal({ request, close, confirm }: { request: ConfirmationRequest; close: () => void; confirm: () => void }) { return <div className="modal-backdrop confirmation-backdrop" onMouseDown={close}><section className="confirmation-modal" role="dialog" aria-modal="true" aria-labelledby="confirmation-title" onMouseDown={event => event.stopPropagation()}><span className="confirmation-icon"><CheckCircle2 size={20} /></span><h2 id="confirmation-title">{request.title}</h2><p>{request.description}</p><footer><button className="secondary-button" onClick={close}>Cancelar</button><button className="dark-button" onClick={confirm}>Confirmar</button></footer></section></div>; }
function NotificationToast({ variant, message, onClose }: { variant: "success" | "error"; message: string; onClose: () => void }) { return <div className={`notification-toast ${variant}`} role={variant === "error" ? "alert" : "status"} aria-live={variant === "error" ? "assertive" : "polite"} aria-atomic="true">{variant === "error" ? <CircleAlert size={18} /> : <CheckCircle2 size={17} />}<span>{message}</span>{variant === "error" && <button onClick={onClose} aria-label="Fechar notificação"><X size={15} /></button>}</div>; }

export function OpportunityDetail({ id, routeBase = "/oportunidades", pageTitle = "Oportunidades" }: { id: string; routeBase?: string; pageTitle?: string }) {
  const { opportunities, loadOpportunity, move, simulations, createBaseCopy } = useOpportunities();
  const router = useRouter();
  const isProspecting = routeBase === "/prospeccao-leads";
  const expectedFunnel: OpportunityFunnel = isProspecting ? "prospeccao" : "base";
  const opportunity = opportunities.find(item => item.id === id && item.funnel === expectedFunnel);
  const [detailLoading, setDetailLoading] = useState(!opportunity);
  const [contextView, setContextView] = useState<"data" | "mover">("data");
  const [contentTab, setContentTab] = useState<OpportunityContentTab>("Histórico");
  const [confirmation, setConfirmation] = useState<ConfirmationRequest | null>(null);
  const [pendingMover, setPendingMover] = useState<PendingMoverTransition | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const stageError = useStageErrorNotification();

  useEffect(() => {
    if (opportunity) { setDetailLoading(false); return; }
    let active = true;
    setDetailLoading(true);
    void loadOpportunity(id).catch(() => null).finally(() => { if (active) setDetailLoading(false); });
    return () => { active = false; };
  }, [id, opportunity, loadOpportunity]);

  if (!opportunity) return <Shell><div className="not-found">{detailLoading ? "Carregando oportunidade…" : "Oportunidade não encontrada."}</div></Shell>;

  const currentIndex = stages.findIndex(s => s.key === opportunity.stage);
  const temperature = opportunity.probability >= 75 ? "Quente" : opportunity.probability >= 45 ? "Morno" : "Frio";
  const requestConfirmation = (request: ConfirmationRequest) => setConfirmation(request);
  const closeConfirmation = () => { confirmation?.cancel?.(); setConfirmation(null); };
  const confirmAction = () => { if (!confirmation) return; confirmation.confirm(); setSuccessMessage(confirmation.success); setConfirmation(null); window.setTimeout(() => setSuccessMessage(""), 3600); };
  const requestStageMove = (stage: Stage) => {
    if (isProspecting) {
      dispatchProspectingStageMove(opportunity, stage, simulations[opportunity.id] ?? [], {
        blocked: stageError.show,
        mover: sections => setPendingMover({ opportunity, destination: stage, sections }),
        confirmation: () => requestConfirmation(createStageChangeConfirmation(opportunity, stage, move)),
      });
      return;
    }
    if (stage !== opportunity.stage) requestConfirmation(createStageChangeConfirmation(opportunity, stage, move));
  };
  const completeMoverTransition = (answers: Record<string, string>) => { if (!pendingMover) return; const destination = stages.find(item => item.key === pendingMover.destination)?.label ?? pendingMover.destination; move(opportunity.id, pendingMover.destination, answers); setPendingMover(null); setSuccessMessage(`Oportunidade movida para ${destination}.`); window.setTimeout(() => setSuccessMessage(""), 3600); };
  const canTransformToBase = opportunity.stage === "contrato_assinado";
  const requestBaseTransformation = () => {
    if (!canTransformToBase) { stageError.showMessage(BASE_TRANSFORMATION_STAGE_MESSAGE); return; }
    requestConfirmation({ title: "Transformar em Oportunidade BASE", description: "Será criada uma cópia desta oportunidade na Base (oportunidades), iniciando em “Não iniciada”. A oportunidade original continuará inalterada em Prospecção.", success: "Oportunidade BASE criada com sucesso.", confirm: () => { const targetId = createBaseCopy(opportunity.id); if (targetId) window.setTimeout(() => router.push(`/oportunidades/${targetId}`), 650); } });
  };

  return <Shell><section className="detail-page">
    <button className="breadcrumb" onClick={() => router.push(routeBase)}><ArrowLeft size={14} /> {pageTitle}</button>
    <header className="detail-header">
      <div className="opportunity-title-row">
        <div><h1>{opportunity.description}</h1><p>Criado em: {formatDate(opportunity.createdAt)}</p></div>
        <div className="detail-actions"><button className="detail-action" onClick={() => setEditOpen(true)}><Pencil size={14} /> Editar oportunidade</button>{isProspecting && <button className="detail-action detail-base-transform" onClick={requestBaseTransformation}><Copy size={14} /> Transformar em &apos;Oportunidade BASE&apos;</button>}</div>
      </div>
      <dl className="metadata">
        <div><dt>Responsável</dt><dd className="metadata-person"><i>{opportunity.owner.initials}</i><span>{opportunity.owner.name}</span></dd></div>
        <div><dt>Unidade responsável</dt><dd>{opportunity.territory}</dd></div>
        <div><dt>Empresa</dt><dd>{opportunity.schoolName}</dd></div>
        <div><dt>Contato principal</dt><dd>{opportunity.contact.name}<small>{opportunity.contact.role}</small></dd></div>
        <div><dt>Temperatura</dt><dd><span className={`temperature ${temperature.toLowerCase()}`}>{temperature}</span></dd></div>
      </dl>
    </header>
    <section className="pipeline-steps" aria-label="Pipeline da oportunidade"><div className="pipeline-track">{stages.map((stage, index) => <button className={index === currentIndex ? "current" : index < currentIndex ? "passed" : "future"} key={stage.key} onClick={() => requestStageMove(stage.key)}>{index < currentIndex && <Check size={11} />}{stage.label}</button>)}</div></section>
    <section className="opportunity-workspace">
      <div className="workspace-navigation">
        <div className="context-tabs" role="tablist" aria-label="Contexto da oportunidade"><button className={contextView === "mover" ? "active" : ""} role="tab" aria-selected={contextView === "mover"} onClick={() => setContextView("mover")}>MOVER</button><button className={contextView === "data" ? "active" : ""} role="tab" aria-selected={contextView === "data"} onClick={() => setContextView("data")}>Dados da Oportunidade</button></div>
        <div className="tabs" role="tablist" aria-label="Conteúdo da oportunidade">{OPPORTUNITY_CONTENT_TABS.map(name => <button className={contentTab === name ? "active" : ""} role="tab" aria-selected={contentTab === name} onClick={() => setContentTab(name)} key={name}>{name}</button>)}</div>
      </div>
      <section className="workspace"><ContextAccordion opportunity={opportunity} view={contextView} requestConfirmation={requestConfirmation} /><DetailTabs opportunity={opportunity} tab={contentTab} requestConfirmation={requestConfirmation} /></section>
    </section>
    {editOpen && <OpportunityFormModal funnel={opportunity.funnel} opportunity={opportunity} close={() => setEditOpen(false)} saved={() => { setEditOpen(false); setSuccessMessage("Oportunidade atualizada com sucesso."); }} />}{confirmation && <ConfirmationModal request={confirmation} close={closeConfirmation} confirm={confirmAction} />}{pendingMover && <MoverTransitionModal key={`${pendingMover.opportunity.id}:${pendingMover.destination}`} transition={pendingMover} close={() => setPendingMover(null)} confirm={completeMoverTransition} />}{stageError.notification && <NotificationToast key={stageError.notification.id} variant="error" message={stageError.notification.message} onClose={stageError.close} />}{successMessage && <NotificationToast variant="success" message={successMessage} onClose={() => setSuccessMessage("")} />}
  </section></Shell>;
}

const MOVER_QUESTIONS = {
  Mapa: ["Qual sistema de ensino / material didático vocês usam hoje? Desde quando?", "Quando vence o contrato de vocês com a editora atual? Existe renovação automática?", "Quantos alunos a escola tem hoje, e como estão distribuídos por segmento (infantil, fundamental, médio)?", "A escola é independente ou faz parte de uma rede ou grupo educacional com outras unidades?"],
  Obstáculo: ["O que te incomoda no material ou sistema que vocês usam hoje? Onde ele trava, o que falta?", "Como está a satisfação de pais, alunos e professores com o material atual?", "Vocês já perderam matrícula para uma escola concorrente por causa do material ou da proposta pedagógica?", "Como está a relação com o fornecedor atual — já tiveram problema de entrega, suporte, reajuste de preço?", "Existe pressão da rede ou do comitê para reduzir custo ou melhorar resultado pedagógico este ano?"],
  Validação: ["Como a troca de material impactaria a captação de novos alunos na próxima matrícula?", "Qual efeito vocês esperam na rematrícula / redução de evasão se o material for atualizado?", "Como a receita do canal SM Direto (retributivo) ajudaria no orçamento da escola?", "Quanto a escola economizaria ou ganharia em eficiência com [produto], comparado ao custo de hoje?", "Como esse resultado ajudaria você a reportar para a rede ou para o comitê?", "Que resultado pedagógico específico (nota, aprovação, engajamento) vocês querem melhorar — e de quanto para quanto?"],
  Evento: ["Até quando vocês precisam decidir para conseguir implementar o novo material a tempo do início do ano letivo?", "Existe uma reunião da rede ou do comitê já marcada onde essa decisão precisa ser aprovada?", "Quando vence o contrato atual com a editora? Existe cláusula de renovação automática que force uma decisão antes?", "Há algum evento da escola (semana pedagógica, planejamento anual, período de matrícula) que trava esse prazo?"],
  "Reconfirmar Evento": ["Além de você, quem mais precisa aprovar essa decisão — coordenador pedagógico, direção da rede ou comitê financeiro?", "Quais critérios pesam mais na escolha entre fornecedores: preço, qualidade pedagógica, prazo de entrega, suporte, relacionamento?", "Como foi o processo da última vez que vocês trocaram de material ou editora — quem decidiu, quanto tempo levou?", "Existe um processo formal de cotação com mais de um fornecedor rodando em paralelo?", "Qual é a política da escola ou da rede para aprovar contratos acima de um determinado valor?"],
} satisfies Record<MoverCategory, readonly string[]>;

type PendingMoverTransition = { opportunity: Opportunity; destination: Stage; sections: MoverCategory[] };

function MoverTransitionModal({ transition, close, confirm }: { transition: PendingMoverTransition; close: () => void; confirm: (answers: Record<string, string>) => void }) {
  const { moverNotes, setMoverNote } = useOpportunities();
  const questions = transition.sections.flatMap(section => MOVER_QUESTIONS[section].map((question, index) => ({ section, question, field: `${section}-${index}` })));
  const [answers, setAnswers] = useState<Record<string, string>>(() => Object.fromEntries(questions.map(({ field }) => [field, moverNotes[`${transition.opportunity.id}:${field}`] ?? ""])));
  const [openSection, setOpenSection] = useState<MoverCategory>(() => transition.sections[0]!);
  const completed = questions.filter(({ field }) => answers[field]?.trim()).length;
  const canConfirm = completed === questions.length;
  const destination = stages.find(stage => stage.key === transition.destination)?.label ?? transition.destination;
  const saveAndConfirm = () => {
    if (!canConfirm) return;
    questions.forEach(({ field }) => setMoverNote(transition.opportunity.id, field, answers[field].trim()));
    confirm(answers);
  };
  return <div className="modal-backdrop mover-transition-backdrop" onMouseDown={close}><section className="mover-transition-modal" role="dialog" aria-modal="true" aria-labelledby="mover-transition-title" onMouseDown={event => event.stopPropagation()}><header><div><span className="mover-transition-eyebrow"><CheckCircle2 size={14} /> Validação MOVER</span><h2 id="mover-transition-title">{transition.sections.join(" + ")}</h2><p>Responda rapidamente para avançar para “{destination}”.</p></div><button onClick={close} aria-label="Fechar"><X size={19} /></button></header><div className="mover-transition-progress"><div><b>{completed}/{questions.length}</b><span> respostas preenchidas</span></div><i aria-hidden="true"><em style={{ width: `${(completed / questions.length) * 100}%` }} /></i></div><div className="mover-transition-fields mover-transition-accordions">{transition.sections.map((section, sectionIndex) => { const isOpen = openSection === section; const sectionQuestions = questions.filter(question => question.section === section); const answered = sectionQuestions.filter(question => answers[question.field]?.trim()).length; const contentId = `mover-transition-section-${sectionIndex}`; return <section className="mover-transition-accordion" key={section}><button className="mover-transition-accordion-trigger" onClick={() => setOpenSection(section)} aria-expanded={isOpen} aria-controls={contentId}><span><b>{section}</b><small>{answered}/{sectionQuestions.length} respondidas</small></span><ChevronDown size={17} className={isOpen ? "turned" : ""} /></button>{isOpen && <div className="mover-transition-accordion-content" id={contentId}>{sectionQuestions.map(({ question, field }) => { const value = answers[field] ?? ""; const number = questions.findIndex(item => item.field === field) + 1; return <article key={field} className={value.trim() ? "is-answered" : ""}><i>{number}</i><label><strong>{question}</strong><textarea value={value} maxLength={400} onChange={event => setAnswers(current => ({ ...current, [field]: event.target.value }))} placeholder="Registre sua resposta..." /></label></article>; })}</div>}</section>; })}</div><footer><p><CheckCircle2 size={16} /> As respostas serão salvas ao avançar.</p><div><button className="secondary-button" onClick={close}>Cancelar</button><button className="dark-button" onClick={saveAndConfirm} disabled={!canConfirm}>Confirmar e avançar</button></div></footer></section></div>;
}

type ContextFields = Array<[string, string | number | undefined]>;

function ContextGroup({ title, fields, open, toggle }: { title: string; fields: ContextFields; open: boolean; toggle: () => void }) {
  return <section className="accordion"><button onClick={toggle} aria-expanded={open}><span>{title}</span><ChevronDown size={15} className={open ? "turned" : ""} /></button>{open && <dl>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>}</section>;
}

function LegacyContextAccordion({ opportunity, view, requestConfirmation }: { opportunity: Opportunity; view: "data" | "mover"; requestConfirmation: (request: ConfirmationRequest) => void }) {
  const [open, setOpen] = useState<string[]>([]);
  const [openMover, setOpenMover] = useState<string[]>([]);
  const [moverDraft, setMoverDraft] = useState<Record<string, string>>({});
  const [profileDraft, setProfileDraft] = useState<Partial<Pick<Account, "classification" | "studentRange">>>({});
  const { master, saveMaster, moverNotes, setMoverNote } = useOpportunities();
  const school = master.accounts.find(item => item.id === opportunity.accountId);
  const network = master.networks.find(item => item.id === school?.networkId);
  const scoreTotal = school?.totalScore ?? 0;
  const ranking = [...master.accounts].sort((a, b) => b.totalScore - a.totalScore || a.schoolName.localeCompare(b.schoolName)).findIndex(item => item.id === school?.id) + 1;
  const classification = scoreTotal >= 85 ? "A" : scoreTotal >= 70 ? "B" : scoreTotal >= 50 ? "C" : "D";
  const toggle = (title: string) => setOpen(items => items.includes(title) ? items.filter(item => item !== title) : [...items, title]);
  const toggleMover = (title: string) => setOpenMover(items => items.includes(title) ? items.filter(item => item !== title) : [...items, title]);
  const schoolFields: ContextFields = [["Nome da Escola", school?.schoolName ?? opportunity.schoolName], ["Nome Fantasia", school?.nomeFantasia], ["Razão Social", school?.razaoSocial], ["CNPJ", school?.cnpj], ["SIC", school?.sic], ["Código MEC", school?.mecCode], ["Status da Conta", school?.accountStatus ?? opportunity.accountStatus], ["Rede", school?.network ?? opportunity.network], ["ID Rede", school?.networkId], ["Congregação", school?.congregation ?? opportunity.congregation], ["Tipo de Organização", school?.networkType]];
  const locationFields: ContextFields = [["CEP", school?.zipCode], ["UF", school?.state ?? opportunity.state], ["Município", school?.city ?? opportunity.city], ["Código Município da Rede", network?.municipalityCode], ["Logradouro", school?.street], ["Número", school?.streetNumber], ["Complemento da Rede", network?.complement], ["Bairro", school?.neighborhood], ["Microrregião da Rede", network?.microregion], ["Mesorregião da Rede", network?.mesoregion]];
  const educationFields: ContextFields = [["Total de Alunos", school?.totalStudents ?? opportunity.totalStudents], ["Educação Infantil", school?.earlyChildhoodStudents], ["Ensino Fundamental I", school?.elementaryOneStudents], ["Ensino Fundamental II", school?.elementaryTwoStudents], ["Ensino Médio", school?.highSchoolStudents]];
  const intelligenceFields: ContextFields = [["Score Total", scoreTotal], ["Potencial Comercial", school?.potential], ["Ranking", ranking ? `${ranking}º` : "—"], ["Classificação", classification]];
  const commercialFields: ContextFields = [["Consultor Responsável", school?.consultant?.name ?? opportunity.owner.name], ["Gestor", school?.manager], ["Território Comercial", school?.salesTerritory ?? opportunity.territory], ["Vertical Comercial", school?.commercialVertical ?? opportunity.vertical]];
  const updateProfile = (field: "classification" | "studentRange", value: string) => { if (!school) return; const next = { ...profileDraft, [field]: value }; setProfileDraft(next); requestConfirmation({ title: "Confirmar atualização do perfil", description: "Deseja salvar esta alteração no perfil da escola?", success: "Perfil da escola atualizado com sucesso.", confirm: () => { saveMaster("accounts", { ...school, ...next, classification: (next.classification ?? school.classification) as Account["classification"], studentRange: next.studentRange ?? school.studentRange }); setProfileDraft({}); }, cancel: () => setProfileDraft({}) }); };
  const saveMover = () => { if (!Object.keys(moverDraft).length) return; requestConfirmation({ title: "Salvar respostas do MOVER", description: "Deseja salvar as alterações feitas nas respostas do MOVER?", success: "Respostas do MOVER salvas com sucesso.", confirm: () => { Object.entries(moverDraft).forEach(([field, value]) => setMoverNote(opportunity.id, field, value)); setMoverDraft({}); }, cancel: () => setMoverDraft({}) }); };
  return <aside className={`context-pane ${view === "mover" ? "show-mover" : "show-data"}`}><h3>Contexto da oportunidade</h3><ContextGroup title="Dados da escola" fields={schoolFields} open={open.includes("Dados da escola")} toggle={() => toggle("Dados da escola")} /><ContextGroup title="Endereço e Localização" fields={locationFields} open={open.includes("Endereço e Localização")} toggle={() => toggle("Endereço e Localização")} /><ContextGroup title="Dados Educacionais" fields={educationFields} open={open.includes("Dados Educacionais")} toggle={() => toggle("Dados Educacionais")} /><section className="accordion"><button onClick={() => toggle("Perfil da Escola")} aria-expanded={open.includes("Perfil da Escola")}><span>Perfil da Escola</span><ChevronDown size={15} className={open.includes("Perfil da Escola") ? "turned" : ""} /></button>{open.includes("Perfil da Escola") && <div className="context-controls"><label>Segmento<select value={profileDraft.classification ?? school?.classification ?? ""} disabled={!school} onChange={event => updateProfile("classification", event.target.value)}><option value="Premium">Premium</option><option value="Intermediário">Intermediário</option><option value="Popular">Popular</option></select></label><label>Faixa de Alunos<select value={profileDraft.studentRange ?? school?.studentRange ?? ""} disabled={!school} onChange={event => updateProfile("studentRange", event.target.value)}><option value="Até 500">Até 500</option><option value="501–800">501–800</option><option value="801–1.200">801–1.200</option><option value="1.201–2.000">1.201–2.000</option><option value="Acima de 2.000">Acima de 2.000</option></select></label></div>}</section><ContextGroup title="Inteligência Comercial" fields={intelligenceFields} open={open.includes("Inteligência Comercial")} toggle={() => toggle("Inteligência Comercial")} /><ContextGroup title="Gestão Comercial" fields={commercialFields} open={open.includes("Gestão Comercial")} toggle={() => toggle("Gestão Comercial")} /><section className="accordion mover-accordion"><button onClick={() => toggle("MOVER")} aria-expanded={open.includes("MOVER")}><span>MOVER</span><ChevronDown size={15} className={open.includes("MOVER") ? "turned" : ""} /></button>{open.includes("MOVER") && <div className="mover-editor"><div className="mover-editor-intro"><b>Registro MOVER</b><p>Organize as informações da oportunidade antes de salvar as alterações.</p></div><div className="mover-groups">{Object.entries(MOVER_QUESTIONS).map(([title, questions]) => <section className="mover-group" key={title}><button onClick={() => toggleMover(title)} aria-expanded={openMover.includes(title)}><span>{title}</span><ChevronDown size={14} className={openMover.includes(title) ? "turned" : ""} /></button>{openMover.includes(title) && <div className="mover-fields">{questions.map((question, index) => { const field = `${title}-${index}`; const value = moverDraft[field] ?? moverNotes[`${opportunity.id}:${field}`] ?? ""; return <label key={field}><span>{question}</span><textarea value={value} maxLength={400} onChange={event => setMoverDraft(current => ({ ...current, [field]: event.target.value }))} placeholder="Registre a resposta ou os próximos pontos a validar..." /><small>{value.length}/400</small></label>; })}</div>}</section>)}</div><footer className="mover-actions"><button className="secondary-button" onClick={() => setMoverDraft({})} disabled={!Object.keys(moverDraft).length}>Cancelar</button><button className="dark-button" onClick={saveMover} disabled={!Object.keys(moverDraft).length}>Salvar alterações</button></footer></div>}</section></aside>;
}
