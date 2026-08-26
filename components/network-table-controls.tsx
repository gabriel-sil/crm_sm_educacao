"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import type { Network } from "../lib/data";
import {
  DEFAULT_NETWORK_COLUMNS, NETWORK_COLUMNS, countActiveNetworkFilters, networkActorName, uniqueNetworkValues,
  type NetworkColumnKey, type NetworkDateFilterKey, type NetworkDateRange, type NetworkFilters,
  type NetworkMultiFilterKey, type NetworkNumericFilterKey, type NetworkNumericRange,
} from "../lib/network-table";

function MultiFilter({ label, values, selected, onToggle }: { label: string; values: string[]; selected: string[]; onToggle: (value: string) => void }) {
  if (!values.length) return null;
  return <fieldset className="school-multi-filter"><legend>{label}</legend><details><summary><span>{selected.length ? `${selected.length} selecionado${selected.length === 1 ? "" : "s"}` : "Todos"}</span><ChevronDown size={14} /></summary><div className="school-multi-options">{values.map(value => <label key={value}><input type="checkbox" checked={selected.includes(value)} onChange={() => onToggle(value)} /><span><Check size={12} />{value}</span></label>)}</div></details></fieldset>;
}

function NumericFilter({ label, value, onChange }: { label: string; value: NetworkNumericRange; onChange: (value: NetworkNumericRange) => void }) {
  return <fieldset className="school-range-filter"><legend>{label}</legend><div><label><span>Mínimo</span><input type="number" min="0" value={value.min} onChange={event => onChange({ ...value, min: event.target.value })} placeholder="0" /></label><label><span>Máximo</span><input type="number" min="0" value={value.max} onChange={event => onChange({ ...value, max: event.target.value })} placeholder="Sem limite" /></label></div></fieldset>;
}

function DateFilter({ label, value, onChange }: { label: string; value: NetworkDateRange; onChange: (value: NetworkDateRange) => void }) {
  return <fieldset className="school-range-filter school-date-filter"><legend>{label}</legend><div><label><span>De</span><input type="date" value={value.from} onChange={event => onChange({ ...value, from: event.target.value })} /></label><label><span>Até</span><input type="date" value={value.to} onChange={event => onChange({ ...value, to: event.target.value })} /></label></div></fieldset>;
}

function FilterSection({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return <details className="school-filter-section" open={open}><summary><b>{title}</b><ChevronDown size={16} /></summary><div>{children}</div></details>;
}

export function NetworkFilterButton({ active, expanded, onClick, buttonRef }: { active: number; expanded: boolean; onClick: () => void; buttonRef?: React.Ref<HTMLButtonElement> }) {
  return <button ref={buttonRef} className={`secondary-button compact-button filter-button school-filter-button ${active ? "has-filters" : ""}`} onClick={onClick} aria-haspopup="dialog" aria-expanded={expanded} aria-controls="network-filter-drawer"><SlidersHorizontal size={14} />Filtros e colunas{active > 0 && <span aria-label={`${active} filtros ativos`}>{active}</span>}</button>;
}

const NETWORK_COLUMN_GROUPS: Array<{ label: string; keys: NetworkColumnKey[] }> = [
  { label: "Identificação", keys: ["network", "code", "id"] },
  { label: "Organização", keys: ["type", "congregation", "status"] },
  { label: "Localização", keys: ["municipalityCode", "complement", "microregion", "mesoregion"] },
  { label: "Conteúdo", keys: ["observations"] },
  { label: "Auditoria", keys: ["createdAt", "createdBy", "updatedAt", "updatedBy", "recordVersion", "archivedAt"] },
];

function NetworkColumnVisibility({ visible, onChange }: { visible: NetworkColumnKey[]; onChange: (columns: NetworkColumnKey[]) => void }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLocaleLowerCase("pt-BR");
  const byKey = new Map(NETWORK_COLUMNS.map(column => [column.key, column]));
  const toggle = (key: NetworkColumnKey) => onChange(visible.includes(key) ? visible.filter(item => item !== key) : [...visible, key]);
  return <details className="school-filter-section table-visibility-section" open>
    <summary><span><b>Visualização da tabela</b><small>{visible.length} de {NETWORK_COLUMNS.length} colunas</small></span><ChevronDown size={16} /></summary>
    <div className="table-visibility-content">
      <label className="column-search"><Search size={14} aria-hidden="true" /><span className="sr-only">Buscar coluna</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar coluna..." /></label>
      <div className="column-groups">{NETWORK_COLUMN_GROUPS.map(group => {
        const columns = group.keys.map(key => byKey.get(key)!).filter(column => !normalized || column.label.toLocaleLowerCase("pt-BR").includes(normalized));
        if (!columns.length) return null;
        return <fieldset key={group.label}><legend>{group.label}</legend><div>{columns.map(column => <label key={column.key} className={column.key === "network" ? "is-required" : ""}><input type="checkbox" checked={visible.includes(column.key)} disabled={column.key === "network"} onChange={() => toggle(column.key)} /><span><Check size={12} />{column.label}{column.key === "network" && <small>Obrigatória</small>}</span></label>)}</div></fieldset>;
      })}</div>
      {normalized && !NETWORK_COLUMNS.some(column => column.label.toLocaleLowerCase("pt-BR").includes(normalized)) && <p className="column-search-empty">Nenhuma coluna encontrada.</p>}
      <div className="column-visibility-actions"><button type="button" className="secondary-button" onClick={() => onChange(NETWORK_COLUMNS.map(column => column.key))}>Mostrar todas</button><button type="button" className="secondary-button" onClick={() => onChange([...DEFAULT_NETWORK_COLUMNS])}>Restaurar padrão</button></div>
    </div>
  </details>;
}

type DrawerProps = {
  filters: NetworkFilters;
  networks: Network[];
  visibleColumns: NetworkColumnKey[];
  onColumnsChange: (columns: NetworkColumnKey[]) => void;
  onToggle: (key: NetworkMultiFilterKey, value: string) => void;
  onNumeric: (key: NetworkNumericFilterKey, value: NetworkNumericRange) => void;
  onDate: (key: NetworkDateFilterKey, value: NetworkDateRange) => void;
  onApply: () => void;
  onClear: () => void;
  onClose: () => void;
};

export function NetworkFilterDrawer({ filters, networks, visibleColumns, onColumnsChange, onToggle, onNumeric, onDate, onApply, onClear, onClose }: DrawerProps) {
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = [...drawerRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), summary, [href], [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);
  const options = (read: (network: Network) => string | number | undefined) => uniqueNetworkValues(networks, read);
  return <aside ref={drawerRef} id="network-filter-drawer" className="filter-drawer school-filter-drawer" role="dialog" aria-modal="true" aria-labelledby="network-filter-drawer-title"><header><div><span>Refinar e personalizar</span><h2 id="network-filter-drawer-title">Filtros e colunas</h2><p>Ajuste a visualização e os critérios antes de aplicar.</p></div><button ref={closeRef} onClick={onClose} aria-label="Fechar filtros e colunas sem aplicar"><X size={18} /></button></header><div className="filter-drawer-body">
    <NetworkColumnVisibility visible={visibleColumns} onChange={onColumnsChange} />
    <FilterSection title="Cadastro" open><MultiFilter label="Status" values={options(network => network.status)} selected={filters.statuses} onToggle={value => onToggle("statuses", value)} /><MultiFilter label="Arquivamento" values={["Ativa", "Arquivada"]} selected={filters.archiveStates} onToggle={value => onToggle("archiveStates", value)} /><MultiFilter label="Tipo de rede" values={options(network => network.type)} selected={filters.types} onToggle={value => onToggle("types", value)} /><MultiFilter label="Congregação" values={options(network => network.congregation)} selected={filters.congregations} onToggle={value => onToggle("congregations", value)} /></FilterSection>
    <FilterSection title="Localização"><MultiFilter label="Código do município" values={options(network => network.municipalityCode)} selected={filters.municipalityCodes} onToggle={value => onToggle("municipalityCodes", value)} /><MultiFilter label="Complemento" values={options(network => network.complement)} selected={filters.complements} onToggle={value => onToggle("complements", value)} /><MultiFilter label="Microrregião" values={options(network => network.microregion)} selected={filters.microregions} onToggle={value => onToggle("microregions", value)} /><MultiFilter label="Mesorregião" values={options(network => network.mesoregion)} selected={filters.mesoregions} onToggle={value => onToggle("mesoregions", value)} /></FilterSection>
    <FilterSection title="Conteúdo"><MultiFilter label="Descrição" values={["Com descrição", "Sem descrição"]} selected={filters.descriptionPresence} onToggle={value => onToggle("descriptionPresence", value)} /><MultiFilter label="Observações" values={["Com observações", "Sem observações"]} selected={filters.observationPresence} onToggle={value => onToggle("observationPresence", value)} /></FilterSection>
    <FilterSection title="Auditoria"><MultiFilter label="Criado por" values={options(network => networkActorName(network.createdBy))} selected={filters.createdBy} onToggle={value => onToggle("createdBy", value)} /><MultiFilter label="Atualizado por" values={options(network => networkActorName(network.updatedBy))} selected={filters.updatedBy} onToggle={value => onToggle("updatedBy", value)} /><NumericFilter label="Versão do registro" value={filters.recordVersion} onChange={value => onNumeric("recordVersion", value)} /><DateFilter label="Data de criação" value={filters.createdAt} onChange={value => onDate("createdAt", value)} /><DateFilter label="Última atualização" value={filters.updatedAt} onChange={value => onDate("updatedAt", value)} /></FilterSection>
  </div><footer><button className="secondary-button" onClick={onClear}>Limpar filtros</button><button className="dark-button" onClick={onApply}>Aplicar alterações</button></footer></aside>;
}

const MULTI_LABELS: Record<NetworkMultiFilterKey, string> = {
  statuses: "Status", archiveStates: "Arquivamento", types: "Tipo", congregations: "Congregação",
  municipalityCodes: "Cód. município", complements: "Complemento", microregions: "Microrregião",
  mesoregions: "Mesorregião", descriptionPresence: "Descrição", observationPresence: "Observações",
  createdBy: "Criado por", updatedBy: "Atualizado por",
};
const DATE_LABELS: Record<NetworkDateFilterKey, string> = { createdAt: "Criação", updatedAt: "Atualização" };

export function NetworkFilterChips({ filters, onChange, onClear }: { filters: NetworkFilters; onChange: (filters: NetworkFilters) => void; onClear: () => void }) {
  if (!countActiveNetworkFilters(filters)) return null;
  const removeMulti = (key: NetworkMultiFilterKey, value: string) => onChange({ ...filters, [key]: filters[key].filter(item => item !== value) });
  return <div className="school-filter-chips" aria-label="Filtros aplicados"><span>Filtros aplicados</span>{(Object.keys(MULTI_LABELS) as NetworkMultiFilterKey[]).flatMap(key => filters[key].map(value => <button key={`${key}-${value}`} onClick={() => removeMulti(key, value)} title={`Remover ${MULTI_LABELS[key]}: ${value}`}>{MULTI_LABELS[key]}: {value}<X size={12} /></button>))}{filters.recordVersion.min || filters.recordVersion.max ? <button onClick={() => onChange({ ...filters, recordVersion: { min: "", max: "" } })}>Versão: {filters.recordVersion.min || "0"}–{filters.recordVersion.max || "∞"}<X size={12} /></button> : null}{(Object.keys(DATE_LABELS) as NetworkDateFilterKey[]).map(key => { const range = filters[key]; if (!range.from && !range.to) return null; return <button key={key} onClick={() => onChange({ ...filters, [key]: { from: "", to: "" } })}>{DATE_LABELS[key]}: {range.from || "início"}–{range.to || "hoje"}<X size={12} /></button>; })}<button className="school-clear-filters" onClick={onClear}>Limpar todos</button></div>;
}
