"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Building2, Calendar, ChevronRight, ExternalLink, FileDown, FileSpreadsheet, Mail, Pencil, Plus, Search, UserRound } from "lucide-react";
import { Account, Consultant, Network, Opportunity, Territory, formatCurrency, formatDate, seedContracts, seedHistory, stages } from "../lib/data";
import { normalizeRepositoryError, repositoryErrorRecoveryGuidance } from "../lib/repository-error";
import { isTechnicalIndependentNetwork, validateNetworkInput, type NetworkInput } from "../lib/network";
import { validateTerritoryInput, type TerritoryInput } from "../lib/territory";
import { buildSchoolImportTemplate, SCHOOL_IMPORT_TEMPLATE_FILENAME } from "../lib/school-import";
import { buildNetworkImportTemplate, NETWORK_IMPORT_TEMPLATE_FILENAME } from "../lib/network-import";
import {
  DEFAULT_NETWORK_COLUMNS, NETWORK_COLUMNS, cloneNetworkFilters, countActiveNetworkFilters, createEmptyNetworkFilters,
  matchesNetworkFilters, matchesNetworkQuery, networkActorName, type NetworkColumn, type NetworkColumnKey,
  type NetworkDateFilterKey, type NetworkDateRange, type NetworkFilters, type NetworkMultiFilterKey,
  type NetworkNumericFilterKey, type NetworkNumericRange,
} from "../lib/network-table";
import {
  DEFAULT_SCHOOL_COLUMNS, SCHOOL_COLUMNS, cloneSchoolFilters, countActiveSchoolFilters, createEmptySchoolFilters,
  matchesSchoolFilters, matchesSchoolQuery, type DateRange, type NumericRange, type SchoolColumn,
  type SchoolColumnKey, type SchoolDateFilterKey, type SchoolFilters, type SchoolMetrics,
  type SchoolMultiFilterKey, type SchoolNumericFilterKey,
} from "../lib/school-table";
import { Shell, useOpportunities } from "./opportunities-app";
import { SchoolImportModal } from "./school-import-modal";
import { NetworkImportModal } from "./network-import-modal";
import { NetworkFilterButton, NetworkFilterChips, NetworkFilterDrawer } from "./network-table-controls";
import { SchoolFilterButton, SchoolFilterChips, SchoolFilterDrawer } from "./school-table-controls";
import { StepModal } from "./step-modal";

const stageLabel = (opportunity: Opportunity) => stages.find(stage => stage.key === opportunity.stage)!;

function AccountAvatar({ account }: { account: Account }) { const name = account.nomeFantasia || account.schoolName || "Escola"; return <span className="account-avatar">{name.split(" ").slice(0, 2).map(word => word[0]).join("")}</span>; }
function OpportunityStatus({ opportunity }: { opportunity: Opportunity }) { const stage = stageLabel(opportunity); return <span className="flow-stage" style={{ "--flow-color": stage.color } as React.CSSProperties}><i />{stage.label}</span>; }

type MasterTab = "schools" | "networks" | "territories";

function networkCell(network: Network, column: NetworkColumn) {
  const text = (value: string | number | null | undefined) => value == null || value === "" ? "—" : String(value);
  const date = (value?: string | null) => value ? formatDate(value, true) : "—";
  const status = network.archivedAt ? "Arquivada" : network.status;
  const statusClass = network.archivedAt ? "archived" : network.status === "Ativo" ? "active" : "inactive";
  const initials = network.name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  switch (column.key) {
    case "network": return <span className="account-name" title={`${network.name} — ${network.description || "Sem descrição"}`}><span className="account-avatar">{initials || "RE"}</span><span><b>{network.name || "Rede sem nome"}</b><small>{network.description || "Sem descrição"}</small></span></span>;
    case "code": return <span title={network.code}>{text(network.code)}</span>;
    case "type": return <span title={network.type}>{text(network.type)}</span>;
    case "congregation": return <span title={network.congregation}>{text(network.congregation)}</span>;
    case "municipalityCode": return <span title={network.municipalityCode}>{text(network.municipalityCode)}</span>;
    case "complement": return <span title={network.complement}>{text(network.complement)}</span>;
    case "microregion": return <span title={network.microregion}>{text(network.microregion)}</span>;
    case "mesoregion": return <span title={network.mesoregion}>{text(network.mesoregion)}</span>;
    case "status": return <span title={status}><i className={`school-status ${statusClass}`}>{status}</i></span>;
    case "createdAt": return <span title={date(network.createdAt)}>{date(network.createdAt)}</span>;
    case "createdBy": { const value = networkActorName(network.createdBy); return <span title={value}>{value || "—"}</span>; }
    case "updatedAt": return <span title={date(network.updatedAt)}>{date(network.updatedAt)}</span>;
    case "updatedBy": { const value = networkActorName(network.updatedBy); return <span title={value}>{value || "—"}</span>; }
    case "recordVersion": return <span className="school-number-cell">{text(network.recordVersion)}</span>;
    case "id": return <span title={network.id}>{text(network.id)}</span>;
    case "observations": return <span title={network.observations}>{text(network.observations)}</span>;
    case "archivedAt": return <span title={date(network.archivedAt)}>{date(network.archivedAt)}</span>;
  }
}

function NetworkEntityList() {
  const { master } = useOpportunities();
  const [query, setQuery] = useState("");
  const [formNetwork, setFormNetwork] = useState<Network | null | undefined>(undefined);
  const [importOpen, setImportOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<NetworkFilters>(createEmptyNetworkFilters);
  const [draftFilters, setDraftFilters] = useState<NetworkFilters>(createEmptyNetworkFilters);
  const [visibleColumns, setVisibleColumns] = useState<NetworkColumnKey[]>(() => [...DEFAULT_NETWORK_COLUMNS]);
  const [draftVisibleColumns, setDraftVisibleColumns] = useState<NetworkColumnKey[]>(() => [...DEFAULT_NETWORK_COLUMNS]);
  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const items = master.networks.filter(network => matchesNetworkQuery(network, query) && matchesNetworkFilters(network, filters));
  const columns = NETWORK_COLUMNS.filter(column => visibleColumns.includes(column.key));
  const tableWidth = columns.reduce((total, column) => total + column.width, 0) + Math.max(0, columns.length - 1) * 14 + 62;
  const gridStyle: React.CSSProperties = { gridTemplateColumns: `${columns.map(column => `${column.width}px`).join(" ")} 48px`, minWidth: tableWidth };
  const activeFilters = countActiveNetworkFilters(filters);
  const openFilters = () => { setDraftFilters(cloneNetworkFilters(filters)); setDraftVisibleColumns([...visibleColumns]); setFiltersOpen(true); };
  const closeFilters = useCallback(() => { setFiltersOpen(false); window.requestAnimationFrame(() => filterTriggerRef.current?.focus()); }, []);
  const toggleDraft = (key: NetworkMultiFilterKey, value: string) => setDraftFilters(current => ({ ...current, [key]: current[key].includes(value) ? current[key].filter(item => item !== value) : [...current[key], value] }));
  const updateNumeric = (key: NetworkNumericFilterKey, value: NetworkNumericRange) => setDraftFilters(current => ({ ...current, [key]: value }));
  const updateDate = (key: NetworkDateFilterKey, value: NetworkDateRange) => setDraftFilters(current => ({ ...current, [key]: value }));
  const clearApplied = () => setFilters(createEmptyNetworkFilters());
  const downloadTemplate = () => { const url = URL.createObjectURL(new Blob([buildNetworkImportTemplate()], { type: "text/csv;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = NETWORK_IMPORT_TEMPLATE_FILENAME; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url); };
  return <div className={`school-list-layout network-list-layout ${filtersOpen ? "filters-open" : ""}`}>
    <div className="master-toolbar school-master-toolbar"><label className="search account-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por rede, código, localização ou auditoria..." /></label><div className="school-toolbar-actions">
      <NetworkFilterButton buttonRef={filterTriggerRef} active={activeFilters} expanded={filtersOpen} onClick={openFilters} />
      <div className="import-action-group"><button className="excel-button compact-button" onClick={() => setImportOpen(true)}><FileSpreadsheet size={14} /> Importar dados</button><button className="template-model-link" onClick={downloadTemplate} title="Baixa um arquivo-modelo vazio para preencher e importar redes" aria-label="Baixar modelo CSV para importar redes"><FileDown size={13} aria-hidden="true" /><span>Precisa do modelo? <b>Baixar CSV</b></span></button></div>
      <button className="dark-button compact-button" onClick={() => setFormNetwork(null)}><Plus size={14} /> Cadastrar rede</button>
    </div></div>
    <NetworkFilterChips filters={filters} onChange={setFilters} onClear={clearApplied} />
    <section className="accounts-table-wrap master-table"><div className="accounts-table-title"><div><h2>Redes cadastradas</h2><p aria-live="polite" aria-atomic="true">{items.length} de {master.networks.length} redes encontradas</p></div><span>Use a rolagem horizontal para consultar todas as informações.</span></div><div className="accounts-table schools-table network-data-table" tabIndex={0} role="table" aria-rowcount={items.length + 1} aria-colcount={columns.length + 1} aria-label="Tabela de redes cadastradas"><div className="account-row account-row-header school-grid-row" style={gridStyle} role="row">{columns.map(column => <span role="columnheader" className={`${column.key === "network" ? "school-sticky-cell" : ""} ${column.numeric ? "school-number-cell" : ""}`} key={column.key}>{column.label}</span>)}<span role="columnheader" className="school-actions-cell">Ações</span></div>{items.map(network => <div className="account-row school-grid-row network-data-row" style={gridStyle} key={network.id} role="row">{columns.map(column => <span role="cell" className={`${column.key === "network" ? "school-sticky-cell" : ""} ${column.numeric ? "school-number-cell" : ""}`} key={column.key}>{networkCell(network, column)}</span>)}<span role="cell" className="school-actions-cell"><button title={`Editar ${network.name}`} aria-label={`Editar ${network.name}`} onClick={() => setFormNetwork(network)}><Pencil size={14} /></button></span></div>)}{!items.length && <div className="school-table-empty"><Building2 size={24} /><b>Nenhuma rede encontrada</b><p>Ajuste a busca ou remova os filtros aplicados.</p><button className="secondary-button" onClick={() => { setQuery(""); clearApplied(); }}>Limpar busca e filtros</button></div>}</div></section>
    {filtersOpen && <NetworkFilterDrawer filters={draftFilters} networks={master.networks} visibleColumns={draftVisibleColumns} onColumnsChange={setDraftVisibleColumns} onToggle={toggleDraft} onNumeric={updateNumeric} onDate={updateDate} onApply={() => { setFilters(cloneNetworkFilters(draftFilters)); setVisibleColumns([...draftVisibleColumns]); closeFilters(); }} onClear={() => setDraftFilters(createEmptyNetworkFilters())} onClose={closeFilters} />}
    {formNetwork !== undefined && <NetworkFormModal network={formNetwork ?? undefined} close={() => setFormNetwork(undefined)} />}{importOpen && <NetworkImportModal close={() => setImportOpen(false)} />}
  </div>;
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) { return <label className="form-field"><span>{label}</span>{children}</label>; }

function NetworkFormModal({ network, close }: { network?: Network; close: () => void }) {
  const { saveNetwork } = useOpportunities();
  const technical = Boolean(network && isTechnicalIndependentNetwork(network));
  const [draft, setDraft] = useState<NetworkInput>(() => ({
    id: network?.id, code: network?.code ?? "", name: network?.name ?? "", type: network?.type ?? "",
    congregation: network?.congregation ?? "", description: network?.description ?? "", observations: network?.observations ?? "",
    municipalityCode: network?.municipalityCode ?? "", complement: network?.complement ?? "", microregion: network?.microregion ?? "", mesoregion: network?.mesoregion ?? "", status: network?.status ?? "Ativo",
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const update = (key: Exclude<keyof NetworkInput, "id">, value: string) => setDraft(current => ({ ...current, [key]: value }));
  const save = async () => {
    const validation = validateNetworkInput(draft);
    if (validation) return setError(validation);
    setSaving(true); setError("");
    try { await saveNetwork(draft); close(); }
    catch (cause) {
      const normalized = normalizeRepositoryError(cause, "cadastro da rede");
      if (normalized.code === "23505") setError("Já existe uma rede com este código.");
      else if (normalized.code === "42501" && technical) setError("A rede técnica Independente não pode ter sua identidade ou situação alterada.");
      else setError(`Não foi possível salvar a rede. ${repositoryErrorRecoveryGuidance(normalized, normalized.source)}${normalized.code ? ` Referência técnica: ${normalized.code}.` : ""}`);
      setSaving(false);
    }
  };
  const fieldValue = (value?: string | number | null) => value == null || value === "" ? "—" : String(value);
  const dateValue = (value?: string | null) => value ? formatDate(value, true) : "—";
  const actorValue = (actor?: Network["createdBy"]) => actor?.name || actor?.id || "—";
  return <StepModal compact title={network ? "Editar rede" : "Cadastrar rede"} steps={["Rede"]} step={0} error={error} saving={saving} onClose={close} onBack={() => undefined} onNext={() => undefined} onSave={save}>
    <div className="network-form">
      <section className="network-form-section"><header><h3>Dados da rede</h3></header><div className="form-grid"><FormField label="Código"><input required autoFocus value={draft.code} disabled={technical} onChange={event => update("code", event.target.value)} /></FormField><FormField label="Nome"><input required value={draft.name} disabled={technical} onChange={event => update("name", event.target.value)} /></FormField><FormField label="Tipo de rede"><input required value={draft.type} disabled={technical} onChange={event => update("type", event.target.value)} /></FormField><FormField label="Congregação"><input value={draft.congregation} onChange={event => update("congregation", event.target.value)} /></FormField></div></section>
      <section className="network-form-section"><header><h3>Localização</h3></header><div className="form-grid"><FormField label="Código do município"><input value={draft.municipalityCode} onChange={event => update("municipalityCode", event.target.value)} /></FormField><FormField label="Complemento"><input value={draft.complement} onChange={event => update("complement", event.target.value)} /></FormField><FormField label="Microrregião"><input value={draft.microregion} onChange={event => update("microregion", event.target.value)} /></FormField><FormField label="Mesorregião"><input value={draft.mesoregion} onChange={event => update("mesoregion", event.target.value)} /></FormField></div></section>
      <section className="network-form-section"><header><h3>Observações</h3></header><div className="form-grid"><div className="network-form-wide"><FormField label="Descrição"><textarea value={draft.description} onChange={event => update("description", event.target.value)} /></FormField></div><div className="network-form-wide"><FormField label="Observações"><textarea value={draft.observations} onChange={event => update("observations", event.target.value)} /></FormField></div></div></section>
      {network && <section className="network-record-summary"><header><h3>Informações do registro</h3></header><dl><div><dt>ID</dt><dd>{fieldValue(network.id)}</dd></div><div><dt>Situação</dt><dd><i className={`master-status ${network.status === "Ativo" ? "active" : "inactive"}`}>{network.status}</i></dd></div><div><dt>Arquivado em</dt><dd>{dateValue(network.archivedAt)}</dd></div><div><dt>Versão do registro</dt><dd>{fieldValue(network.recordVersion)}</dd></div><div><dt>Criado em</dt><dd>{dateValue(network.createdAt)}</dd></div><div><dt>Criado por</dt><dd>{actorValue(network.createdBy)}</dd></div><div><dt>Atualizado em</dt><dd>{dateValue(network.updatedAt)}</dd></div><div><dt>Atualizado por</dt><dd>{actorValue(network.updatedBy)}</dd></div></dl></section>}
    </div>
  </StepModal>;
}

function TerritoryFormModal({ territory, close }: { territory?: Territory; close: () => void }) {
  const { master, saveTerritory } = useOpportunities();
  const [draft, setDraft] = useState<TerritoryInput>(() => ({
    id: territory?.id,
    code: territory?.code ?? "",
    name: territory?.name ?? "",
    regionId: territory?.regionId ?? "",
    verticalId: territory?.verticalId ?? "",
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const update = (key: Exclude<keyof TerritoryInput, "id">, value: string) => setDraft(current => ({ ...current, [key]: value }));
  const save = async () => {
    const validation = validateTerritoryInput(draft);
    if (validation) return setError(validation);
    setSaving(true); setError("");
    try {
      await saveTerritory(draft);
      close();
    } catch (cause) {
      const normalized = normalizeRepositoryError(cause, "cadastro do território");
      if (normalized.code === "23505") setError("Já existe um território com este código. Informe outro código.");
      else {
        const reference = normalized.code ? ` Referência técnica: ${normalized.code}.` : "";
        setError(`Não foi possível salvar o território. ${repositoryErrorRecoveryGuidance(normalized, normalized.source)}${reference}`);
      }
      setSaving(false);
    }
  };
  const fieldValue = (value?: string | number | null) => value == null || value === "" ? "—" : String(value);
  const dateValue = (value?: string | null) => value ? formatDate(value, true) : "—";
  const actorValue = (actor?: Territory["createdBy"]) => actor?.name || actor?.id || "—";
  return <StepModal compact title={territory ? "Editar território" : "Cadastrar território"} steps={["Território"]} step={0} error={error} saving={saving} onClose={close} onBack={() => undefined} onNext={() => undefined} onSave={save}>
    <div className="territory-form">
      <section className="territory-form-section"><header><h3>Identificação</h3></header><div className="form-grid">
        <FormField label="Código"><input required autoFocus value={draft.code} onChange={event => update("code", event.target.value)} /></FormField>
        <FormField label="Nome"><input required value={draft.name} onChange={event => update("name", event.target.value)} /></FormField>
      </div></section>
      <section className="territory-form-section"><header><h3>Cobertura comercial</h3></header><div className="form-grid">
        <FormField label="Região comercial"><select required value={draft.regionId} onChange={event => update("regionId", event.target.value)}><option value="">Selecione</option>{master.commercialRegions.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
        <FormField label="Vertical de negócio"><select required value={draft.verticalId} onChange={event => update("verticalId", event.target.value)}><option value="">Selecione</option>{master.businessVerticals.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></FormField>
      </div></section>
      {territory && <section className="territory-record-summary"><header><h3>Informações do registro</h3></header><dl><div><dt>ID</dt><dd>{fieldValue(territory.id)}</dd></div><div><dt>Versão do registro</dt><dd>{fieldValue(territory.recordVersion)}</dd></div><div><dt>Criado em</dt><dd>{dateValue(territory.createdAt)}</dd></div><div><dt>Criado por</dt><dd>{actorValue(territory.createdBy)}</dd></div><div><dt>Atualizado em</dt><dd>{dateValue(territory.updatedAt)}</dd></div><div><dt>Atualizado por</dt><dd>{actorValue(territory.updatedBy)}</dd></div></dl></section>}
    </div>
  </StepModal>;
}

function TerritoriesList() {
  const { master } = useOpportunities();
  const [query, setQuery] = useState("");
  const [formTerritory, setFormTerritory] = useState<Territory | null | undefined>(undefined);
  const search = query.toLocaleLowerCase();
  const items = master.territories.filter(item => `${item.name} ${item.code} ${item.vertical} ${item.regional} ${item.updatedBy?.name ?? ""}`.toLocaleLowerCase().includes(search));
  const count = query ? `${items.length} de ${master.territories.length} registros encontrados` : `${master.territories.length} registros encontrados`;
  const actorValue = (actor?: Territory["updatedBy"]) => actor?.name || actor?.id || "—";
  return <><section className="accounts-table-wrap master-table"><div className="accounts-table-title"><div><h2>Territórios</h2><p>{count}</p></div><button className="dark-button compact-button" onClick={() => setFormTerritory(null)}><Plus size={14} /> Cadastrar território</button></div><label className="search account-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por código, território, região ou vertical..." /></label><div className="accounts-table territory-table"><div className="territory-table-row territory-table-header"><span>Código</span><span>Território</span><span>Região comercial</span><span>Vertical</span><span>Última atualização</span><span>Atualizado por</span><span /></div>{items.map(item => <div className="territory-table-row" key={item.id}><span>{item.code || "—"}</span><span className="territory-name-cell"><b>{item.name || "—"}</b></span><span>{item.regional || "—"}</span><span>{item.vertical || "—"}</span><span>{item.updatedAt ? formatDate(item.updatedAt, true) : "—"}</span><span>{actorValue(item.updatedBy)}</span><div className="master-actions"><button title="Editar território" onClick={() => setFormTerritory(item)}><Pencil size={14} /></button></div></div>)}</div></section>{formTerritory !== undefined && <TerritoryFormModal territory={formTerritory ?? undefined} close={() => setFormTerritory(undefined)} />}</>;
}

function SchoolFormModal({ account, close }: { account?: Account; close: () => void }) {
  const { master, saveSchool } = useOpportunities(); const [step, setStep] = useState(0); const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  const independentNetwork = master.networks.find(item => item.status === "Ativo" && (item.type === "Independente" || item.name === "Independente")); const firstTerritory = master.territories[0]; const firstConsultant = master.consultants.find(item => item.status === "Ativo");
  if (!independentNetwork || !firstTerritory || !firstConsultant) throw new Error("Cadastros-mestre obrigatórios não disponíveis.");
  const [draft, setDraft] = useState<Account>(() => {
    if (account) return { ...account, contact: { ...account.contact, relationshipRole: account.contact.relationshipRole ?? account.contact.role, phone: account.contact.phone ?? "", isPrimary: true, validFrom: account.contact.validFrom ?? new Date().toISOString(), validTo: account.contact.validTo ?? null } };
    const id = crypto.randomUUID();
    const initials = firstConsultant.name.split(" ").map(part => part[0]).slice(0, 2).join("");
    return { id, schoolId: `ESC-${id.replaceAll("-", "").slice(0, 8).toUpperCase()}`, schoolName: "", nomeFantasia: "", razaoSocial: "", cnpj: "", sic: "", mecCode: "", website: "", segment: "", accountStatus: "Incluído", networkId: "", network: "", congregation: "", networkType: "", territoryId: firstTerritory.id, salesTerritory: firstTerritory.code, commercialVertical: firstTerritory.vertical, consultantId: firstConsultant.profileId, consultant: { name: firstConsultant.name, initials }, owner: { name: firstConsultant.name, initials }, manager: firstConsultant.manager, address: "", street: "", streetNumber: "", neighborhood: "", zipCode: "", city: "", state: "", size: "", enrollmentYear: new Date().getFullYear(), totalStudents: 0, earlyChildhoodStudents: 0, elementaryOneStudents: 0, elementaryTwoStudents: 0, highSchoolStudents: 0, classification: "Popular", studentRange: "", commercialScore: 0, totalScore: 0, potential: "", nec: "Não", contact: { name: "", role: "", relationshipRole: "", phone: "", email: "", isPrimary: true, validFrom: new Date().toISOString(), validTo: null }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  });
  const [necDecision, setNecDecision] = useState<Account["nec"] | null>(() => account?.nec ?? (account ? "Não" : null));
  const [belongsToNetwork, setBelongsToNetwork] = useState<boolean | null>(() => account ? !(account.networkId === independentNetwork.id || account.network === "Independente" || account.networkType === "Independente") : null);
  const [networkDraft, setNetworkDraft] = useState<Network>(() => ({ ...(master.networks.find(item => item.id === draft.networkId) ?? independentNetwork) }));
  const update = <K extends keyof Account>(key: K, value: Account[K]) => setDraft(current => ({ ...current, [key]: value }));
  const updateNumber = (key: "earlyChildhoodStudents" | "elementaryOneStudents" | "elementaryTwoStudents" | "highSchoolStudents", value: string) => setDraft(current => ({ ...current, [key]: Number(value) || 0, hasEnrollmentData: true }));
  const selectNetwork = (networkId: string) => { const network = master.networks.find(item => item.id === networkId); if (!network) return; setNetworkDraft({ ...network }); setDraft(current => ({ ...current, networkId, network: network.name, congregation: network.congregation, networkType: network.type })); };
  const selectNetworkMembership = (belongs: boolean) => { setBelongsToNetwork(belongs); setError(""); if (!belongs) { setNetworkDraft({ ...independentNetwork }); setDraft(current => ({ ...current, networkId: independentNetwork.id, network: independentNetwork.name, congregation: independentNetwork.congregation, networkType: independentNetwork.type })); } else if (draft.networkId === independentNetwork.id || draft.networkType === "Independente") { setDraft(current => ({ ...current, networkId: "", network: "", congregation: "", networkType: "" })); } };
  const selectTerritory = (territoryId: string) => { const territory = master.territories.find(item => item.id === territoryId); setDraft(current => territory ? ({ ...current, territoryId, salesTerritory: territory.code, commercialVertical: territory.vertical }) : ({ ...current, territoryId: "", salesTerritory: "", commercialVertical: "" })); };
  const selectConsultant = (consultantId: string) => { const consultant = master.consultants.find(item => item.profileId === consultantId || item.id === consultantId); if (!consultant) { setDraft(current => ({ ...current, consultantId: "", consultant: { name: "Não atribuído", initials: "NA" }, owner: { name: "Não atribuído", initials: "NA" }, manager: "" })); return; } const initials = consultant.name.split(" ").map(part => part[0]).slice(0, 2).join(""); setDraft(current => ({ ...current, consultantId: consultant.profileId, consultant: { name: consultant.name, initials }, owner: { name: consultant.name, initials }, manager: consultant.manager })); };
  const totalStudents = draft.earlyChildhoodStudents + draft.elementaryOneStudents + draft.elementaryTwoStudents + draft.highSchoolStudents;
  const validate = () => {
    if (step === 0 && draft.cnpj && draft.cnpj.replace(/\D/g, "").length !== 14) return "O CNPJ informado deve conter 14 dígitos.";
    if (step === 0 && necDecision === null) return "Informe se a escola é NEC.";
    if (step === 1 && belongsToNetwork === null) return "Informe se a escola pertence a uma rede.";
    if (step === 1 && belongsToNetwork && !draft.networkId) return "Selecione a rede à qual a escola pertence.";
    if (step === 2 && draft.state && !/^[A-Z]{2}$/.test(draft.state)) return "A UF deve conter duas letras.";
    if (step === 3 && [draft.earlyChildhoodStudents, draft.elementaryOneStudents, draft.elementaryTwoStudents, draft.highSchoolStudents].some(value => !Number.isInteger(value) || value < 0)) return "As quantidades de alunos devem ser números inteiros não negativos.";
    if (step === 5 && draft.contact.email && !/^\S+@\S+\.\S+$/.test(draft.contact.email)) return "Informe um e-mail de contato válido.";
    return "";
  };
  const next = () => { const message = validate(); if (message) return setError(message); setError(""); setStep(current => current + 1); };
  const save = async () => { const message = validate(); if (message) return setError(message); setSaving(true); setError(""); const resolvedName = draft.nomeFantasia.trim() || draft.razaoSocial.trim() || draft.schoolName.trim(); const pendingValidation = !resolvedName || resolvedName.startsWith("Escola pendente —") || !draft.razaoSocial.trim() || !draft.nomeFantasia.trim() || !draft.segment.trim() || draft.segment === "Não informado" || draft.classification === "Não informado" || necDecision == null || necDecision === "Não informado" || !draft.networkId || !draft.territoryId || !draft.consultantId; try { await saveSchool({ ...draft, nec: necDecision ?? "Não informado", schoolName: resolvedName || draft.schoolName, totalStudents, pendingValidation, address: [draft.street, draft.streetNumber, draft.neighborhood, draft.city, draft.state].filter(Boolean).join(" · "), updatedAt: new Date().toISOString() }, master.canManageMasterData && belongsToNetwork ? networkDraft : undefined, !account); close(); } catch (cause) { const normalized = normalizeRepositoryError(cause, "cadastro da escola"); const reference = normalized.code ? ` Referência técnica: ${normalized.code}.` : ""; setError(`Não foi possível salvar o cadastro completo. ${repositoryErrorRecoveryGuidance(normalized, normalized.source)}${reference}`); setSaving(false); } };
  const steps = ["Identificação", "Organização", "Localização", "Educacional", "Comercial", "Contato e revisão"];
  return <StepModal title={account ? "Editar escola" : "Cadastrar escola"} description="Complete uma seção por vez. Os vínculos comerciais são atualizados automaticamente." steps={steps} step={step} error={error} saving={saving} onClose={close} onBack={() => { setError(""); setStep(current => current - 1); }} onNext={next} onSave={save}>
    {step === 0 && <div className="form-grid"><FormField label="SIC"><input value={draft.sic} onChange={event => update("sic", event.target.value)} /></FormField><FormField label="Código MEC"><input value={draft.mecCode} onChange={event => update("mecCode", event.target.value)} /></FormField><FormField label="Razão social"><input value={draft.razaoSocial} onChange={event => update("razaoSocial", event.target.value)} /></FormField><FormField label="Nome fantasia"><input value={draft.nomeFantasia} onChange={event => update("nomeFantasia", event.target.value)} /></FormField><FormField label="CNPJ"><input value={draft.cnpj} onChange={event => update("cnpj", event.target.value)} placeholder="00.000.000/0000-00" /></FormField><FormField label="Status"><select value={draft.accountStatus} onChange={event => update("accountStatus", event.target.value as Account["accountStatus"])}>{["Cliente Ativo", "Cliente Inativo", "Incluído", "Aguardando Exclusão", "Aguardando Inativação"].map(item => <option key={item}>{item}</option>)}</select></FormField><FormField label="Segmento educacional"><input value={draft.segment} onChange={event => update("segment", event.target.value)} placeholder="Ex.: Educação Básica" /></FormField><FormField label="Classificação"><select value={draft.classification} onChange={event => update("classification", event.target.value as Account["classification"])}>{["Não informado", "Premium", "Intermediário", "Popular"].map(item => <option key={item}>{item}</option>)}</select></FormField><FormField label="Site"><input value={draft.website} onChange={event => update("website", event.target.value)} placeholder="www.escola.edu.br" /></FormField><fieldset className="network-membership nec-membership"><legend>A escola é NEC (Núcleo Escola Católica)?</legend><div role="radiogroup" aria-label="A escola é NEC (Núcleo Escola Católica)?"><label className={necDecision === "Sim" ? "selected" : ""}><input type="radio" name="school-nec" checked={necDecision === "Sim"} onChange={() => { setNecDecision("Sim"); setError(""); }} />Sim</label><label className={necDecision === "Não" ? "selected" : ""}><input type="radio" name="school-nec" checked={necDecision === "Não"} onChange={() => { setNecDecision("Não"); setError(""); }} />Não</label><label className={necDecision === "Não informado" ? "selected" : ""}><input type="radio" name="school-nec" checked={necDecision === "Não informado"} onChange={() => { setNecDecision("Não informado"); setError(""); }} />Não informado</label></div></fieldset></div>}
    {step === 1 && <div className="form-review"><fieldset className="network-membership"><legend>A escola pertence a uma rede?</legend><p>Informe se a escola faz parte de uma rede ou grupo educacional.</p><div role="radiogroup" aria-label="A escola pertence a uma rede?"><label className={belongsToNetwork === true ? "selected" : ""}><input type="radio" name="belongs-to-network" checked={belongsToNetwork === true} onChange={() => selectNetworkMembership(true)} />Sim, pertence a uma rede</label><label className={belongsToNetwork === false ? "selected" : ""}><input type="radio" name="belongs-to-network" checked={belongsToNetwork === false} onChange={() => selectNetworkMembership(false)} />Não, é uma escola independente</label></div></fieldset>{belongsToNetwork === true && <><div className="form-grid"><FormField label="Rede"><select value={draft.networkId} onChange={event => selectNetwork(event.target.value)}><option value="">Selecione a rede</option>{master.networks.filter(item => item.status === "Ativo" && item.id !== independentNetwork.id && item.type !== "Independente").map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</select></FormField>{master.canManageMasterData && <><FormField label="Código do município da rede"><input value={networkDraft.municipalityCode} onChange={event => setNetworkDraft(current => ({ ...current, municipalityCode: event.target.value }))} /></FormField><FormField label="Complemento da rede"><input value={networkDraft.complement} onChange={event => setNetworkDraft(current => ({ ...current, complement: event.target.value }))} /></FormField><FormField label="Microrregião da rede"><input value={networkDraft.microregion} onChange={event => setNetworkDraft(current => ({ ...current, microregion: event.target.value }))} /></FormField><FormField label="Mesorregião da rede"><input value={networkDraft.mesoregion} onChange={event => setNetworkDraft(current => ({ ...current, mesoregion: event.target.value }))} /></FormField></>}</div><div className="review-card"><span className="page-kicker">Dados compartilhados da rede</span><b>{networkDraft.name || "Rede não selecionada"}</b><p>{networkDraft.congregation || "Congregação não informada"} · {networkDraft.type || "Tipo não informado"}</p>{!master.canManageMasterData && <p>Código do município: {networkDraft.municipalityCode || "—"} · Complemento: {networkDraft.complement || "—"} · Microrregião: {networkDraft.microregion || "—"} · Mesorregião: {networkDraft.mesoregion || "—"}</p>}</div></>}{belongsToNetwork === false && <div className="review-card independent-school-note"><span className="page-kicker">Escola independente</span><b>Nenhuma rede será selecionada</b><p>O cadastro será associado internamente à categoria Independente, sem criar ou alterar dados de uma rede.</p></div>}</div>}
    {step === 2 && <div className="form-grid"><FormField label="UF"><input value={draft.state} maxLength={2} onChange={event => update("state", event.target.value.toUpperCase())} /></FormField><FormField label="Cidade"><input value={draft.city} onChange={event => update("city", event.target.value)} /></FormField><FormField label="CEP"><input value={draft.zipCode} onChange={event => update("zipCode", event.target.value)} /></FormField><FormField label="Logradouro"><input value={draft.street} onChange={event => update("street", event.target.value)} /></FormField><FormField label="Número"><input value={draft.streetNumber} onChange={event => update("streetNumber", event.target.value)} /></FormField><FormField label="Bairro"><input value={draft.neighborhood} onChange={event => update("neighborhood", event.target.value)} /></FormField></div>}
    {step === 3 && <div className="form-review"><div className="form-grid"><FormField label="Educação Infantil"><input type="number" min="0" step="1" value={draft.earlyChildhoodStudents} onChange={event => updateNumber("earlyChildhoodStudents", event.target.value)} /></FormField><FormField label="Ensino Fundamental I"><input type="number" min="0" step="1" value={draft.elementaryOneStudents} onChange={event => updateNumber("elementaryOneStudents", event.target.value)} /></FormField><FormField label="Ensino Fundamental II"><input type="number" min="0" step="1" value={draft.elementaryTwoStudents} onChange={event => updateNumber("elementaryTwoStudents", event.target.value)} /></FormField><FormField label="Ensino Médio"><input type="number" min="0" step="1" value={draft.highSchoolStudents} onChange={event => updateNumber("highSchoolStudents", event.target.value)} /></FormField><FormField label="Faixa de alunos"><input value={draft.studentRange} onChange={event => update("studentRange", event.target.value)} placeholder="Ex.: Faixa 3" /></FormField></div><div className="review-card"><span className="page-kicker">Total calculado</span><b>{totalStudents.toLocaleString("pt-BR")} alunos</b><p>A soma será salva automaticamente para o ano letivo de {draft.enrollmentYear}.</p></div></div>}
    {step === 4 && <div className="form-review"><div className="form-grid"><FormField label="Território"><select value={draft.territoryId} onChange={event => selectTerritory(event.target.value)}><option value="">Não atribuído</option>{master.territories.map(item => <option value={item.id} key={item.id}>{item.code} · {item.name}</option>)}</select></FormField><FormField label="Consultor"><select value={draft.consultantId} onChange={event => selectConsultant(event.target.value)}><option value="">Não atribuído</option>{master.consultants.filter(item => item.status === "Ativo").map(item => <option value={item.profileId} key={item.profileId}>{item.name}</option>)}</select></FormField></div><div className="review-card"><span className="page-kicker">Estrutura derivada</span><b>{draft.commercialVertical || "Vertical não informada"}</b><p>Gestor: {draft.manager || "Não atribuído"}</p></div></div>}
    {step === 5 && <div className="form-review"><div className="form-grid"><FormField label="Nome do contato"><input value={draft.contact.name} onChange={event => update("contact", { ...draft.contact, name: event.target.value })} /></FormField><FormField label="Cargo do contato"><input value={draft.contact.role} onChange={event => update("contact", { ...draft.contact, role: event.target.value })} /></FormField><FormField label="Papel no relacionamento"><input value={draft.contact.relationshipRole ?? ""} onChange={event => update("contact", { ...draft.contact, relationshipRole: event.target.value })} /></FormField><FormField label="Telefone"><input value={draft.contact.phone ?? ""} onChange={event => update("contact", { ...draft.contact, phone: event.target.value })} /></FormField><FormField label="E-mail do contato"><input type="email" value={draft.contact.email} onChange={event => update("contact", { ...draft.contact, email: event.target.value })} /></FormField></div><div className="review-card"><span className="page-kicker">Revisão do cadastro</span><b>{draft.nomeFantasia || "Nome da escola"}</b><p>{draft.cnpj || "CNPJ não informado"} · {draft.network || "Rede não selecionada"} · {draft.salesTerritory || "Território não selecionado"}</p></div></div>}
  </StepModal>;
}

function schoolCell(account: Account, column: SchoolColumn, metrics: SchoolMetrics) {
  const text = (value: string | number | undefined | null) => value == null || value === "" ? "—" : String(value);
  const number = (value: number | undefined) => Number(value ?? 0).toLocaleString("pt-BR");
  const status = account.archivedAt ? "Arquivada" : account.accountStatus;
  const statusClass = account.archivedAt ? "archived" : account.accountStatus === "Cliente Inativo" ? "inactive" : "active";
  switch (column.key) {
    case "school": return <span className="account-name" title={`${account.nomeFantasia} — ${account.razaoSocial}`}><AccountAvatar account={account} /><span><b>{account.nomeFantasia || account.schoolName}</b><small>{account.razaoSocial || "Razão social não informada"}</small></span></span>;
    case "schoolId": return <span title={account.schoolId}>{text(account.schoolId)}</span>;
    case "cnpj": return <span className="account-cnpj" title={account.cnpj}>{text(account.cnpj)}</span>;
    case "codes": return <span className="school-code-cell" title={`SIC: ${text(account.sic)} · MEC: ${text(account.mecCode)}`}><b>SIC {text(account.sic)}</b><small>MEC {text(account.mecCode)}</small></span>;
    case "segment": return <span title={account.segment}>{text(account.segment)}</span>;
    case "classification": return <span title={account.classification}>{account.classification}</span>;
    case "nec": return <span><i className={`nec-status ${account.nec === "Sim" ? "yes" : "no"}`}>{account.nec}</i></span>;
    case "network": return <span title={account.network || "Independente"}>{account.network || "Independente"}</span>;
    case "congregation": return <span title={account.congregation}>{text(account.congregation)}</span>;
    case "location": { const location = [account.city, account.state].filter(Boolean).join(" / ") || "—"; return <span title={location}>{location}</span>; }
    case "totalStudents": return <span className="school-number-cell">{number(account.totalStudents)}</span>;
    case "commercialScore": return <span className="school-number-cell">{number(account.commercialScore)}%</span>;
    case "totalScore": return <span className="school-number-cell">{number(account.totalScore)}%</span>;
    case "potential": return <span title={account.potential}>{text(account.potential)}</span>;
    case "strategy": return <span title={account.strategy}>{text(account.strategy)}</span>;
    case "pendingValidation": return <span title={account.pendingValidation ? "Cadastro incompleto: revise e complemente os dados" : "Cadastro validado"}><i className={`school-status ${account.pendingValidation ? "pending" : "active"}`}>{account.pendingValidation ? "Pendente de validação" : "Validada"}</i></span>;
    case "consultant": return <span className="owner-cell" title={account.consultant.name}><i>{account.consultant.initials}</i>{account.consultant.name}</span>;
    case "territory": return <span title={account.salesTerritory}>{text(account.salesTerritory)}</span>;
    case "vertical": return <span title={account.commercialVertical}>{text(account.commercialVertical)}</span>;
    case "opportunities": return <span className="school-number-cell"><b className="op-count">{metrics.opportunityCount}</b></span>;
    case "pipeline": return <span className="school-number-cell account-value" title={formatCurrency(metrics.pipelineValue)}>{formatCurrency(metrics.pipelineValue)}</span>;
    case "status": return <span title={status}><i className={`school-status ${statusClass}`}>{status}</i></span>;
    case "updatedAt": return <span title={account.updatedAt ? formatDate(account.updatedAt, true) : "—"}>{account.updatedAt ? formatDate(account.updatedAt, true) : "—"}</span>;
    case "networkType": return <span title={account.networkType}>{text(account.networkType)}</span>;
    case "studentRange": return <span title={account.studentRange}>{text(account.studentRange)}</span>;
    case "enrollmentYear": return <span className="school-number-cell">{text(account.enrollmentYear)}</span>;
    case "earlyChildhoodStudents": return <span className="school-number-cell">{number(account.earlyChildhoodStudents)}</span>;
    case "elementaryOneStudents": return <span className="school-number-cell">{number(account.elementaryOneStudents)}</span>;
    case "elementaryTwoStudents": return <span className="school-number-cell">{number(account.elementaryTwoStudents)}</span>;
    case "highSchoolStudents": return <span className="school-number-cell">{number(account.highSchoolStudents)}</span>;
    case "healthScore": return <span className="school-number-cell">{account.healthScore == null ? "—" : number(account.healthScore)}</span>;
    case "manager": return <span title={account.manager}>{text(account.manager)}</span>;
    case "portfolioType": return <span>{text(account.portfolioType)}</span>;
    case "isKeyAccount": return <span>{text(account.isKeyAccount)}</span>;
    case "website": { const website = account.website?.trim(); const href = website && /^https?:\/\//i.test(website) ? website : website ? `https://${website}` : ""; return <span title={website}>{href ? <a className="school-website" href={href} target="_blank" rel="noreferrer" onClick={event => event.stopPropagation()}>{website}</a> : "—"}</span>; }
    case "createdAt": return <span title={account.createdAt ? formatDate(account.createdAt, true) : "—"}>{account.createdAt ? formatDate(account.createdAt, true) : "—"}</span>;
  }
}

function SchoolsList() {
  const router = useRouter();
  const { opportunities, master } = useOpportunities();
  const [query, setQuery] = useState("");
  const [formAccount, setFormAccount] = useState<Account | null | undefined>(undefined);
  const [importOpen, setImportOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<SchoolFilters>(createEmptySchoolFilters);
  const [draftFilters, setDraftFilters] = useState<SchoolFilters>(createEmptySchoolFilters);
  const [visibleColumns, setVisibleColumns] = useState<SchoolColumnKey[]>(() => [...DEFAULT_SCHOOL_COLUMNS]);
  const [draftVisibleColumns, setDraftVisibleColumns] = useState<SchoolColumnKey[]>(() => [...DEFAULT_SCHOOL_COLUMNS]);
  const [page, setPage] = useState(1);
  const filterTriggerRef = useRef<HTMLButtonElement>(null);
  const metrics = useMemo(() => {
    const linked = new Map<string, SchoolMetrics>();
    opportunities.forEach(opportunity => { const current = linked.get(opportunity.accountId) ?? { opportunityCount: 0, pipelineValue: 0 }; current.opportunityCount += 1; current.pipelineValue += Number(opportunity.value ?? 0); linked.set(opportunity.accountId, current); });
    return new Map(master.accounts.map(account => { const fallback = linked.get(account.id) ?? { opportunityCount: 0, pipelineValue: 0 }; return [account.id, { opportunityCount: account.opportunityCount ?? fallback.opportunityCount, pipelineValue: account.pipelineValue ?? fallback.pipelineValue }] as const; }));
  }, [master.accounts, opportunities]);
  const accounts = useMemo(() => master.accounts.filter(account => matchesSchoolQuery(account, query) && matchesSchoolFilters(account, filters, metrics.get(account.id) ?? { opportunityCount: 0, pipelineValue: 0 })), [filters, master.accounts, metrics, query]);
  const pageSize = 100;
  const pageCount = Math.max(1, Math.ceil(accounts.length / pageSize));
  const pageAccounts = accounts.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [filters, query]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);
  const columns = SCHOOL_COLUMNS.filter(column => visibleColumns.includes(column.key));
  const tableWidth = columns.reduce((total, column) => total + column.width, 0) + Math.max(0, columns.length - 1) * 14 + 62;
  const gridStyle: React.CSSProperties = { gridTemplateColumns: `${columns.map(column => `${column.width}px`).join(" ")} 48px`, minWidth: tableWidth };
  const activeFilters = countActiveSchoolFilters(filters);
  const openFilters = () => { setDraftFilters(cloneSchoolFilters(filters)); setDraftVisibleColumns([...visibleColumns]); setFiltersOpen(true); };
  const closeFilters = useCallback(() => { setFiltersOpen(false); window.requestAnimationFrame(() => filterTriggerRef.current?.focus()); }, []);
  const toggleDraft = (key: SchoolMultiFilterKey, value: string) => setDraftFilters(current => ({ ...current, [key]: current[key].includes(value) ? current[key].filter(item => item !== value) : [...current[key], value] }));
  const updateNumeric = (key: SchoolNumericFilterKey, value: NumericRange) => setDraftFilters(current => ({ ...current, [key]: value }));
  const updateDate = (key: SchoolDateFilterKey, value: DateRange) => setDraftFilters(current => ({ ...current, [key]: value }));
  const clearApplied = () => setFilters(createEmptySchoolFilters());
  const downloadTemplate = () => { const url = URL.createObjectURL(new Blob([buildSchoolImportTemplate()], { type: "text/csv;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = SCHOOL_IMPORT_TEMPLATE_FILENAME; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url); };
  const openSchool = (account: Account) => router.push(`/contas-escolas/${account.id}`);
  return <div className={`school-list-layout ${filtersOpen ? "filters-open" : ""}`}>
    <div className="master-toolbar school-master-toolbar"><label className="search account-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por escola, CNPJ, códigos, rede ou cidade..." /></label><div className="school-toolbar-actions">
      <SchoolFilterButton buttonRef={filterTriggerRef} active={activeFilters} expanded={filtersOpen} onClick={openFilters} />
      <div className="import-action-group"><button className="excel-button compact-button" onClick={() => setImportOpen(true)}><FileSpreadsheet size={14} /> Importar dados</button><button className="template-model-link" onClick={downloadTemplate} title="Baixa um arquivo-modelo vazio para preencher e importar escolas" aria-label="Baixar modelo CSV para importar escolas"><FileDown size={13} aria-hidden="true" /><span>Precisa do modelo? <b>Baixar CSV</b></span></button></div>
      <button className="dark-button compact-button" onClick={() => setFormAccount(null)}><Plus size={14} /> Cadastrar escola</button>
    </div></div>
    <SchoolFilterChips filters={filters} onChange={setFilters} onClear={clearApplied} />
    <section className="accounts-table-wrap"><div className="accounts-table-title"><div><h2>Escolas cadastradas</h2><p aria-live="polite" aria-atomic="true">{accounts.length} de {master.accounts.length} escolas encontradas</p></div><span>Use a rolagem horizontal para consultar todas as informações.</span></div><div className="accounts-table schools-table" tabIndex={0} role="table" aria-rowcount={pageAccounts.length + 1} aria-colcount={columns.length + 1} aria-label="Tabela de escolas cadastradas"><div className="account-row account-row-header school-grid-row" style={gridStyle} role="row">{columns.map(column => <span role="columnheader" className={`${column.key === "school" ? "school-sticky-cell" : ""} ${column.numeric ? "school-number-cell" : ""}`} key={column.key}>{column.label}</span>)}<span role="columnheader" className="school-actions-cell">Ações</span></div>{pageAccounts.map(account => { const accountMetrics = metrics.get(account.id) ?? { opportunityCount: 0, pipelineValue: 0 }; return <div className="account-row school-grid-row school-data-row" style={gridStyle} key={account.id} role="row" onClick={() => openSchool(account)}>{columns.map(column => <span role="cell" className={`${column.key === "school" ? "school-sticky-cell" : ""} ${column.numeric ? "school-number-cell" : ""}`} key={column.key}>{column.key === "school" ? <button className="school-row-link" aria-label={`Abrir ${account.nomeFantasia || account.schoolName}`} onClick={event => { event.stopPropagation(); openSchool(account); }}>{schoolCell(account, column, accountMetrics)}</button> : schoolCell(account, column, accountMetrics)}</span>)}<span role="cell" className="school-actions-cell"><button title={account.archivedAt ? "Escola arquivada" : "Editar escola"} aria-label={account.archivedAt ? `${account.nomeFantasia || account.schoolName} está arquivada` : `Editar ${account.nomeFantasia || account.schoolName}`} disabled={Boolean(account.archivedAt)} onClick={event => { event.stopPropagation(); setFormAccount(account); }}><Pencil size={14} /></button><ChevronRight size={17} aria-hidden="true" /></span></div>; })}{!accounts.length && <div className="school-table-empty"><Building2 size={24} /><b>Nenhuma escola encontrada</b><p>Ajuste a busca ou remova os filtros aplicados.</p><button className="secondary-button" onClick={() => { setQuery(""); clearApplied(); }}>Limpar busca e filtros</button></div>}</div>{accounts.length > pageSize && <nav className="school-pagination" aria-label="Paginação de escolas"><button className="secondary-button" disabled={page === 1} onClick={() => setPage(current => current - 1)}>Anterior</button><span>Página <b>{page}</b> de {pageCount} · {pageAccounts.length} nesta página</span><button className="secondary-button" disabled={page === pageCount} onClick={() => setPage(current => current + 1)}>Próxima</button></nav>}</section>
    {filtersOpen && <SchoolFilterDrawer filters={draftFilters} accounts={master.accounts} visibleColumns={draftVisibleColumns} onColumnsChange={setDraftVisibleColumns} onToggle={toggleDraft} onNumeric={updateNumeric} onDate={updateDate} onApply={() => { setFilters(cloneSchoolFilters(draftFilters)); setVisibleColumns([...draftVisibleColumns]); closeFilters(); }} onClear={() => setDraftFilters(createEmptySchoolFilters())} onClose={closeFilters} />}
    {formAccount !== undefined && <SchoolFormModal account={formAccount ?? undefined} close={() => setFormAccount(undefined)} />}{importOpen && <SchoolImportModal close={() => setImportOpen(false)} />}
  </div>;
}

export function AccountsList() {
  const { master } = useOpportunities(); const [tab, setTab] = useState<MasterTab>("schools"); const tabs: Array<[MasterTab, string]> = [["schools", "Escolas"], ["networks", "Redes"], ["territories", "Territórios"]];
  return <Shell><section className="accounts-page schools-master-page"><header className="accounts-header"><div><span className="page-kicker">Cadastro mestre</span><h1>Contas / Escolas</h1><p>Escolas, redes e territórios vinculados à operação comercial.</p></div></header><div className="account-tabs master-tabs" role="tablist">{tabs.map(([key, label]) => <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>)}</div>{tab === "schools" ? <SchoolsList /> : tab === "networks" ? <NetworkEntityList /> : <TerritoriesList />}</section></Shell>;
}

function AccountDetailHeader({ account, linked }: { account: Account; linked: Opportunity[] }) { const router = useRouter(); const total = linked.reduce((sum, opportunity) => sum + opportunity.value, 0); return <><button className="breadcrumb" onClick={() => router.push("/contas-escolas")}><ArrowLeft size={15} /> Contas / Escolas</button><header className="account-detail-header"><div className="account-title"><AccountAvatar account={account} /><div><span className="page-kicker">Conta cadastrada</span><h1>{account.nomeFantasia}</h1><p>{account.razaoSocial} <i>·</i> {account.cnpj}</p></div></div><div className="account-header-stats"><div><span>Oportunidades</span><b>{linked.length}</b></div><div><span>Valor em pipeline</span><b>{formatCurrency(total)}</b></div></div></header></>; }

function AccountProfile({ account }: { account: Account }) { const data = [["CNPJ", account.cnpj], ["Razão social", account.razaoSocial], ["Nome fantasia", account.nomeFantasia], ["Segmento", account.segment], ["Porte", account.size], ["Website", account.website], ["Endereço", account.address], ["Conta criada em", formatDate(account.createdAt)], ["Última atualização", formatDate(account.updatedAt)]]; return <section className="account-profile"><div className="panel-heading"><div><span className="page-kicker">Informações cadastrais</span><h2>Cadastro da conta</h2></div><Building2 size={19} /></div><dl>{data.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{label === "Website" ? <a href={`https://${value}`} target="_blank" rel="noreferrer">{value}<ExternalLink size={13} /></a> : value}</dd></div>)}</dl></section>; }

function ContactCard({ account }: { account: Account }) { return <section className="contact-card"><span className="page-kicker">Relacionamento</span><h2>Contato e responsabilidade</h2><div className="contact-person"><span className="account-avatar">{account.contact.name.split(" ").map(value => value[0]).slice(0, 2).join("")}</span><div><b>{account.contact.name}</b><span>{account.contact.role}</span></div></div><a href={`mailto:${account.contact.email}`}><Mail size={14} />{account.contact.email}</a><div className="owner-line"><UserRound size={15} /><span>Owner <b>{account.owner.name}</b></span><i>{account.owner.initials}</i></div></section>; }

function SchoolDataPanel({ kicker, title, fields }: { kicker: string; title: string; fields: Array<[string, string | number]> }) { return <section className="account-profile"><div className="panel-heading"><div><span className="page-kicker">{kicker}</span><h2>{title}</h2></div><Building2 size={19} /></div><dl>{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>; }

function ContractsAndHistory({ account }: { account: Account }) { const contracts = seedContracts.filter(contract => contract.accountId === account.id); const history = seedHistory.filter(entry => entry.entityId === account.id); return <><section className="quick-opportunities"><div className="panel-heading"><div><span className="page-kicker">Documentos comerciais</span><h2>Contratos</h2></div></div>{contracts.length ? contracts.map(contract => <div className="relationship-row" key={contract.id}><span><b>{contract.title}</b><small>{formatDate(contract.startedAt)} · {contract.status}</small></span><strong>{contract.id}</strong></div>) : <div className="relationship-empty">Nenhum contrato associado.</div>}</section><section className="quick-opportunities"><div className="panel-heading"><div><span className="page-kicker">Rastreabilidade</span><h2>Histórico</h2></div></div>{history.length ? history.map(entry => <div className="relationship-row" key={entry.id}><span><b>{entry.field}</b><small>{entry.oldValue} → {entry.newValue} · {entry.user}</small></span><strong>{formatDate(entry.changedAt)}</strong></div>) : <div className="relationship-empty">Nenhuma alteração registrada.</div>}</section></>; }

function OpportunityFlow({ account, linked }: { account: Account; linked: Opportunity[] }) { const router = useRouter(); const total = linked.reduce((sum, item) => sum + item.value, 0); return <section className="opportunity-flow"><div className="panel-heading"><div><span className="page-kicker">Mapa de relacionamento</span><h2>Oportunidades vinculadas</h2><p>Esta conta possui {linked.length} oportunidade{linked.length === 1 ? "" : "s"} conectada{linked.length === 1 ? "" : "s"} ao mesmo CNPJ.</p></div><span className="flow-total">{formatCurrency(total)}</span></div><div className={`flow-canvas ${linked.length === 1 ? "single-node" : ""}`} style={{ "--node-count": linked.length } as React.CSSProperties}><div className="parent-card"><span className="parent-icon"><Building2 size={20} /></span><div><span>CONTA / CNPJ</span><b>{account.nomeFantasia}</b><small>{account.cnpj}</small></div></div><div className="flow-trunk"><i /></div><div className="flow-nodes">{linked.map((opportunity, index) => <div className="flow-node-wrap" key={opportunity.id}><span className="flow-connector"><i>{index + 1}</i></span><button className="flow-node" onClick={() => router.push(`/oportunidades/${opportunity.id}`)}><div className="flow-node-top"><OpportunityStatus opportunity={opportunity} /><ArrowUpRight size={16} /></div><b>{opportunity.description}</b><strong>{formatCurrency(opportunity.value)}</strong><div><span className="avatar">{opportunity.owner.initials}</span><small><Calendar size={12} />{formatDate(opportunity.nextMeeting, true)}</small></div></button></div>)}</div></div><div className="stage-summary">{stages.map(stage => { const items = linked.filter(item => item.stage === stage.key); return <div key={stage.key}><i style={{ background: stage.color }} /><span>{stage.label}</span><b>{items.length}</b></div>; })}</div></section>; }

function OpportunitiesQuickList({ linked }: { linked: Opportunity[] }) { const router = useRouter(); return <section className="quick-opportunities"><div className="panel-heading"><div><span className="page-kicker">Leitura rápida</span><h2>Lista de oportunidades</h2></div></div>{linked.map(opportunity => <button key={opportunity.id} onClick={() => router.push(`/oportunidades/${opportunity.id}`)}><span><b>{opportunity.description}</b><small>{opportunity.owner.name} · Próxima reunião {formatDate(opportunity.nextMeeting, true)}</small></span><OpportunityStatus opportunity={opportunity} /><strong>{formatCurrency(opportunity.value)}</strong><ArrowUpRight size={16} /></button>)}</section>; }

type SchoolTab = "resumo" | "educacional" | "organizacao" | "comercial" | "relacionamentos";
export function AccountDetail({ id }: { id: string }) { const { opportunities, master } = useOpportunities(); const [tab, setTab] = useState<SchoolTab>("resumo"); const account = master.accounts.find(item => item.id === id); if (!account) return <Shell><div className="not-found">Escola não encontrada.</div></Shell>; const network = master.networks.find(item => item.id === account.networkId); const linked = opportunities.filter(opportunity => opportunity.accountId === account.id); const tabs: Array<[SchoolTab, string]> = [["resumo", "Resumo"], ["educacional", "Dados Educacionais"], ["organizacao", "Estrutura Organizacional"], ["comercial", "Comercial"], ["relacionamentos", "Relacionamentos"]]; return <Shell><section className="account-detail-page"><AccountDetailHeader account={account} linked={linked} /><div className="account-tabs school-tabs" role="tablist" aria-label="Detalhes da escola">{tabs.map(([key, label]) => <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)} role="tab" aria-selected={tab === key}>{key === "relacionamentos" && <span className="tab-count">{linked.length}</span>}{label}</button>)}</div>{tab === "resumo" && <section className="company-tab-content"><SchoolDataPanel kicker="Visão geral" title="Resumo da escola" fields={[["Código da Escola", account.schoolId], ["Nome da Escola", account.schoolName], ["Rede", account.network], ["Congregação", account.congregation], ["CNPJ", account.cnpj], ["Cidade / UF", `${account.city}, ${account.state}`], ["Segmento", account.classification], ["NEC", account.nec], ["Status", account.accountStatus], ["Total de Alunos", account.totalStudents], ["Score", `${account.commercialScore}%`], ["Território", account.salesTerritory], ["Consultor", account.consultant.name]]} /><ContactCard account={account} /></section>}{tab === "educacional" && <SchoolDataPanel kicker="Dados educacionais" title="Distribuição de alunos" fields={[["Educação Infantil", account.earlyChildhoodStudents], ["Ensino Fundamental I", account.elementaryOneStudents], ["Ensino Fundamental II", account.elementaryTwoStudents], ["Ensino Médio", account.highSchoolStudents], ["Total de Alunos", account.totalStudents], ["Faixa de Alunos", account.studentRange]]} />}{tab === "organizacao" && <SchoolDataPanel kicker="Estrutura organizacional" title="Rede de ensino" fields={[["ID Rede", account.networkId], ["Rede", account.network], ["Congregação", account.congregation], ["Tipo de Organização", account.networkType], ["Código do Município da Rede", network?.municipalityCode ?? ""], ["Complemento da Rede", network?.complement ?? ""], ["Microrregião da Rede", network?.microregion ?? ""], ["Mesorregião da Rede", network?.mesoregion ?? ""], ["SIC", account.sic], ["Código MEC", account.mecCode]]} />}{tab === "comercial" && <SchoolDataPanel kicker="Gestão comercial" title="Responsabilidade e classificação" fields={[["Território", account.salesTerritory], ["Vertical", account.commercialVertical], ["Consultor", account.consultant.name], ["Gestor", account.manager], ["Score Comercial", `${account.commercialScore}%`], ["Score Total", `${account.totalScore}%`], ["Potencial", account.potential]]} />}{tab === "relacionamentos" && <section className="opportunities-tab-content"><OpportunityFlow account={account} linked={linked} /><OpportunitiesQuickList linked={linked} /><ContractsAndHistory account={account} /></section>}</section></Shell>; }
