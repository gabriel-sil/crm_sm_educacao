"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Columns3, Search, SlidersHorizontal, X } from "lucide-react";
import type { Account } from "../lib/data";
import {
  DEFAULT_SCHOOL_COLUMNS, SCHOOL_COLUMNS, countActiveSchoolFilters, uniqueSchoolValues,
  type DateRange, type NumericRange, type SchoolColumnKey, type SchoolDateFilterKey,
  type SchoolFilters, type SchoolMultiFilterKey, type SchoolNumericFilterKey,
} from "../lib/school-table";

type MultiFilterProps = {
  label: string;
  values: string[];
  selected: string[];
  onToggle: (value: string) => void;
};

function MultiFilter({ label, values, selected, onToggle }: MultiFilterProps) {
  if (!values.length) return null;
  return <fieldset className="school-multi-filter"><legend>{label}</legend><details><summary><span>{selected.length ? `${selected.length} selecionado${selected.length === 1 ? "" : "s"}` : "Todos"}</span><ChevronDown size={14} /></summary><div className="school-multi-options">{values.map(value => <label key={value}><input type="checkbox" checked={selected.includes(value)} onChange={() => onToggle(value)} /><span><Check size={12} />{value}</span></label>)}</div></details></fieldset>;
}

function NumericFilter({ label, value, onChange, prefix }: { label: string; value: NumericRange; onChange: (value: NumericRange) => void; prefix?: string }) {
  return <fieldset className="school-range-filter"><legend>{label}</legend><div><label><span>Mínimo</span><i>{prefix}</i><input type="number" min="0" value={value.min} onChange={event => onChange({ ...value, min: event.target.value })} placeholder="0" /></label><label><span>Máximo</span><i>{prefix}</i><input type="number" min="0" value={value.max} onChange={event => onChange({ ...value, max: event.target.value })} placeholder="Sem limite" /></label></div></fieldset>;
}

function DateFilter({ label, value, onChange }: { label: string; value: DateRange; onChange: (value: DateRange) => void }) {
  return <fieldset className="school-range-filter school-date-filter"><legend>{label}</legend><div><label><span>De</span><input type="date" value={value.from} onChange={event => onChange({ ...value, from: event.target.value })} /></label><label><span>Até</span><input type="date" value={value.to} onChange={event => onChange({ ...value, to: event.target.value })} /></label></div></fieldset>;
}

function FilterSection({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return <details className="school-filter-section" open={open}><summary><b>{title}</b><ChevronDown size={16} /></summary><div>{children}</div></details>;
}

export function SchoolFilterButton({ active, expanded, onClick, buttonRef }: { active: number; expanded: boolean; onClick: () => void; buttonRef?: React.Ref<HTMLButtonElement> }) {
  return <button ref={buttonRef} className={`secondary-button compact-button filter-button school-filter-button ${active ? "has-filters" : ""}`} onClick={onClick} aria-haspopup="dialog" aria-expanded={expanded} aria-controls="school-filter-drawer"><SlidersHorizontal size={14} />Filtros e colunas{active > 0 && <span aria-label={`${active} filtros ativos`}>{active}</span>}</button>;
}

const SCHOOL_COLUMN_GROUPS: Array<{ label: string; keys: SchoolColumnKey[] }> = [
  { label: "Identificação", keys: ["school", "schoolId", "cnpj", "codes"] },
  { label: "Organização", keys: ["segment", "classification", "nec", "network", "congregation", "networkType"] },
  { label: "Localização", keys: ["location"] },
  { label: "Educacional", keys: ["totalStudents", "studentRange", "enrollmentYear", "earlyChildhoodStudents", "elementaryOneStudents", "elementaryTwoStudents", "highSchoolStudents"] },
  { label: "Comercial", keys: ["commercialScore", "totalScore", "healthScore", "potential", "strategy", "pendingValidation", "consultant", "manager", "territory", "vertical", "portfolioType", "isKeyAccount"] },
  { label: "Relacionamentos e auditoria", keys: ["opportunities", "pipeline", "status", "website", "createdAt", "updatedAt"] },
];

function SchoolColumnVisibility({ visible, onChange }: { visible: SchoolColumnKey[]; onChange: (columns: SchoolColumnKey[]) => void }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLocaleLowerCase("pt-BR");
  const byKey = new Map(SCHOOL_COLUMNS.map(column => [column.key, column]));
  const toggle = (key: SchoolColumnKey) => onChange(visible.includes(key) ? visible.filter(item => item !== key) : [...visible, key]);
  return <details className="school-filter-section table-visibility-section" open>
    <summary><span><b>Visualização da tabela</b><small>{visible.length} de {SCHOOL_COLUMNS.length} colunas</small></span><ChevronDown size={16} /></summary>
    <div className="table-visibility-content">
      <label className="column-search"><Search size={14} aria-hidden="true" /><span className="sr-only">Buscar coluna</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar coluna..." /></label>
      <div className="column-groups">{SCHOOL_COLUMN_GROUPS.map(group => {
        const columns = group.keys.map(key => byKey.get(key)!).filter(column => !normalized || column.label.toLocaleLowerCase("pt-BR").includes(normalized));
        if (!columns.length) return null;
        return <fieldset key={group.label}><legend>{group.label}</legend><div>{columns.map(column => <label key={column.key} className={column.key === "school" ? "is-required" : ""}><input type="checkbox" checked={visible.includes(column.key)} disabled={column.key === "school"} onChange={() => toggle(column.key)} /><span><Check size={12} />{column.label}{column.key === "school" && <small>Obrigatória</small>}</span></label>)}</div></fieldset>;
      })}</div>
      {normalized && !SCHOOL_COLUMNS.some(column => column.label.toLocaleLowerCase("pt-BR").includes(normalized)) && <p className="column-search-empty">Nenhuma coluna encontrada.</p>}
      <div className="column-visibility-actions"><button type="button" className="secondary-button" onClick={() => onChange(SCHOOL_COLUMNS.map(column => column.key))}>Mostrar todas</button><button type="button" className="secondary-button" onClick={() => onChange([...DEFAULT_SCHOOL_COLUMNS])}>Restaurar padrão</button></div>
    </div>
  </details>;
}

type DrawerProps = {
  filters: SchoolFilters;
  accounts: Account[];
  visibleColumns: SchoolColumnKey[];
  onColumnsChange: (columns: SchoolColumnKey[]) => void;
  onToggle: (key: SchoolMultiFilterKey, value: string) => void;
  onNumeric: (key: SchoolNumericFilterKey, value: NumericRange) => void;
  onDate: (key: SchoolDateFilterKey, value: DateRange) => void;
  onApply: () => void;
  onClear: () => void;
  onClose: () => void;
};

export function SchoolFilterDrawer({ filters, accounts, visibleColumns, onColumnsChange, onToggle, onNumeric, onDate, onApply, onClear, onClose }: DrawerProps) {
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
  const options = (read: (account: Account) => string | number | undefined) => uniqueSchoolValues(accounts, read);
  return <aside ref={drawerRef} id="school-filter-drawer" className="filter-drawer school-filter-drawer" role="dialog" aria-modal="true" aria-labelledby="school-filter-drawer-title"><header><div><span>Refinar e personalizar</span><h2 id="school-filter-drawer-title">Filtros e colunas</h2><p>Ajuste a visualização e os critérios antes de aplicar.</p></div><button ref={closeRef} onClick={onClose} aria-label="Fechar filtros e colunas sem aplicar"><X size={18} /></button></header><div className="filter-drawer-body">
    <SchoolColumnVisibility visible={visibleColumns} onChange={onColumnsChange} />
    <FilterSection title="Cadastro" open><MultiFilter label="Status cadastral" values={options(account => account.accountStatus)} selected={filters.statuses} onToggle={value => onToggle("statuses", value)} /><MultiFilter label="Validação" values={["Pendente de validação", "Validada"]} selected={filters.validationStates} onToggle={value => onToggle("validationStates", value)} /><MultiFilter label="Arquivamento" values={["Ativa", "Arquivada"]} selected={filters.archiveStates} onToggle={value => onToggle("archiveStates", value)} /><MultiFilter label="Segmento educacional" values={options(account => account.segment)} selected={filters.segments} onToggle={value => onToggle("segments", value)} /><MultiFilter label="Classificação" values={options(account => account.classification)} selected={filters.classifications} onToggle={value => onToggle("classifications", value)} /><MultiFilter label="NEC" values={["Sim", "Não", "Não informado"]} selected={filters.nec} onToggle={value => onToggle("nec", value)} /></FilterSection>
    <FilterSection title="Organização"><MultiFilter label="Rede" values={options(account => account.network || "Independente")} selected={filters.networks} onToggle={value => onToggle("networks", value)} /><MultiFilter label="Congregação" values={options(account => account.congregation)} selected={filters.congregations} onToggle={value => onToggle("congregations", value)} /><MultiFilter label="Tipo de rede" values={options(account => account.networkType)} selected={filters.networkTypes} onToggle={value => onToggle("networkTypes", value)} /></FilterSection>
    <FilterSection title="Localização"><MultiFilter label="UF" values={options(account => account.state)} selected={filters.states} onToggle={value => onToggle("states", value)} /><MultiFilter label="Cidade" values={options(account => account.city)} selected={filters.cities} onToggle={value => onToggle("cities", value)} /></FilterSection>
    <FilterSection title="Educacional"><MultiFilter label="Faixa de alunos" values={options(account => account.studentRange)} selected={filters.studentRanges} onToggle={value => onToggle("studentRanges", value)} /><MultiFilter label="Ano letivo" values={options(account => account.enrollmentYear)} selected={filters.enrollmentYears} onToggle={value => onToggle("enrollmentYears", value)} /><NumericFilter label="Total de alunos" value={filters.totalStudents} onChange={value => onNumeric("totalStudents", value)} /><NumericFilter label="Educação infantil" value={filters.earlyChildhoodStudents} onChange={value => onNumeric("earlyChildhoodStudents", value)} /><NumericFilter label="Fundamental I" value={filters.elementaryOneStudents} onChange={value => onNumeric("elementaryOneStudents", value)} /><NumericFilter label="Fundamental II" value={filters.elementaryTwoStudents} onChange={value => onNumeric("elementaryTwoStudents", value)} /><NumericFilter label="Ensino médio" value={filters.highSchoolStudents} onChange={value => onNumeric("highSchoolStudents", value)} /></FilterSection>
    <FilterSection title="Comercial"><MultiFilter label="Estratégia" values={options(account => account.strategy)} selected={filters.strategies} onToggle={value => onToggle("strategies", value)} /><MultiFilter label="Consultor" values={options(account => account.consultant.name)} selected={filters.consultants} onToggle={value => onToggle("consultants", value)} /><MultiFilter label="Gestor" values={options(account => account.manager)} selected={filters.managers} onToggle={value => onToggle("managers", value)} /><MultiFilter label="Território" values={options(account => account.salesTerritory)} selected={filters.territories} onToggle={value => onToggle("territories", value)} /><MultiFilter label="Vertical" values={options(account => account.commercialVertical)} selected={filters.verticals} onToggle={value => onToggle("verticals", value)} /><MultiFilter label="Potencial" values={options(account => account.potential)} selected={filters.potentials} onToggle={value => onToggle("potentials", value)} /><MultiFilter label="Carteira" values={options(account => account.portfolioType)} selected={filters.portfolioTypes} onToggle={value => onToggle("portfolioTypes", value)} /><MultiFilter label="Conta estratégica" values={options(account => account.isKeyAccount)} selected={filters.keyAccounts} onToggle={value => onToggle("keyAccounts", value)} /><NumericFilter label="Score comercial" value={filters.commercialScore} onChange={value => onNumeric("commercialScore", value)} /><NumericFilter label="Score total" value={filters.totalScore} onChange={value => onNumeric("totalScore", value)} /><NumericFilter label="Health Score" value={filters.healthScore} onChange={value => onNumeric("healthScore", value)} /></FilterSection>
    <FilterSection title="Oportunidades"><MultiFilter label="Vínculo" values={["Com oportunidades", "Sem oportunidades"]} selected={filters.opportunityPresence} onToggle={value => onToggle("opportunityPresence", value)} /><NumericFilter label="Quantidade de oportunidades" value={filters.opportunityCount} onChange={value => onNumeric("opportunityCount", value)} /><NumericFilter label="Valor em pipeline" prefix="R$" value={filters.pipelineValue} onChange={value => onNumeric("pipelineValue", value)} /></FilterSection>
    <FilterSection title="Datas"><DateFilter label="Data de criação" value={filters.createdAt} onChange={value => onDate("createdAt", value)} /><DateFilter label="Última atualização" value={filters.updatedAt} onChange={value => onDate("updatedAt", value)} /></FilterSection>
  </div><footer><button className="secondary-button" onClick={onClear}>Limpar filtros</button><button className="dark-button" onClick={onApply}>Aplicar alterações</button></footer></aside>;
}

const MULTI_LABELS: Record<SchoolMultiFilterKey, string> = {
  statuses: "Status", archiveStates: "Arquivamento", segments: "Segmento", classifications: "Classificação", nec: "NEC",
  networks: "Rede", congregations: "Congregação", networkTypes: "Tipo de rede", states: "UF", cities: "Cidade",
  studentRanges: "Faixa", enrollmentYears: "Ano", consultants: "Consultor", managers: "Gestor", territories: "Território",
  verticals: "Vertical", potentials: "Potencial", portfolioTypes: "Carteira", keyAccounts: "Conta estratégica", strategies: "Estratégia", validationStates: "Validação", opportunityPresence: "Oportunidades",
};
const NUMERIC_LABELS: Record<SchoolNumericFilterKey, string> = {
  totalStudents: "Total de alunos", earlyChildhoodStudents: "Educação infantil", elementaryOneStudents: "Fundamental I",
  elementaryTwoStudents: "Fundamental II", highSchoolStudents: "Ensino médio", commercialScore: "Score comercial",
  totalScore: "Score total", healthScore: "Health Score", opportunityCount: "Qtd. oportunidades", pipelineValue: "Pipeline",
};
const DATE_LABELS: Record<SchoolDateFilterKey, string> = { createdAt: "Criação", updatedAt: "Atualização" };

export function SchoolFilterChips({ filters, onChange, onClear }: { filters: SchoolFilters; onChange: (filters: SchoolFilters) => void; onClear: () => void }) {
  const active = countActiveSchoolFilters(filters);
  if (!active) return null;
  const removeMulti = (key: SchoolMultiFilterKey, value: string) => onChange({ ...filters, [key]: filters[key].filter(item => item !== value) });
  return <div className="school-filter-chips" aria-label="Filtros aplicados"><span>Filtros aplicados</span>{(Object.keys(MULTI_LABELS) as SchoolMultiFilterKey[]).flatMap(key => filters[key].map(value => <button key={`${key}-${value}`} onClick={() => removeMulti(key, value)} title={`Remover ${MULTI_LABELS[key]}: ${value}`}>{MULTI_LABELS[key]}: {value}<X size={12} /></button>))}{(Object.keys(NUMERIC_LABELS) as SchoolNumericFilterKey[]).map(key => { const range = filters[key]; if (!range.min && !range.max) return null; return <button key={key} onClick={() => onChange({ ...filters, [key]: { min: "", max: "" } })}>{NUMERIC_LABELS[key]}: {range.min || "0"}–{range.max || "∞"}<X size={12} /></button>; })}{(Object.keys(DATE_LABELS) as SchoolDateFilterKey[]).map(key => { const range = filters[key]; if (!range.from && !range.to) return null; return <button key={key} onClick={() => onChange({ ...filters, [key]: { from: "", to: "" } })}>{DATE_LABELS[key]}: {range.from || "início"}–{range.to || "hoje"}<X size={12} /></button>; })}<button className="school-clear-filters" onClick={onClear}>Limpar todos</button></div>;
}
