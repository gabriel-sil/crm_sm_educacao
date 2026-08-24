"use client";

import { CircleHelp } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { OpportunityCoreRow } from "../lib/data";
import { CommercialParameters, clamp } from "../lib/simulator";

type CoreMatrixProps = {
  rows: OpportunityCoreRow[];
  years: number;
  parameters: CommercialParameters;
  subtitle: string;
  onRowChange?: (id: string, changes: Partial<OpportunityCoreRow>) => void;
  readOnly?: boolean;
};

type MatrixNumberInputProps = {
  ariaLabel: string;
  value: number | null;
  placeholder: string;
  min: number;
  max?: number;
  step: number;
  disabled?: boolean;
  suffix?: string;
  className?: string;
  normalize: (value: string) => number;
  onCommit: (value: number) => void;
};

type HelpTipProps = {
  label: string;
  children: React.ReactNode;
};

export const coreSegmentLabel = (segment: OpportunityCoreRow["segment"]) => segment === "Fundamental Anos Iniciais" ? "Fundamental I" : segment === "Fundamental Anos Finais" ? "Fundamental II" : segment;

function HelpTip({ label, children }: HelpTipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return <span ref={wrapperRef} className="matrix-help-wrap" onPointerEnter={() => setOpen(true)} onPointerLeave={() => setOpen(false)}>
    <button type="button" className="matrix-help" aria-label={`Ajuda sobre ${label}`} aria-describedby={open ? tooltipId : undefined} aria-expanded={open} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)}>
      <CircleHelp aria-hidden="true" size={15} />
    </button>
    {open && <span id={tooltipId} className="matrix-tooltip" role="tooltip">{children}</span>}
  </span>;
}

function MatrixFieldLabel({ children, help }: { children: React.ReactNode; help: string }) {
  return <span className="matrix-field-label"><span>{children}</span><HelpTip label={typeof children === "string" ? children : "este campo"}>{help}</HelpTip></span>;
}

function MatrixNumberInput({ ariaLabel, value, placeholder, min, max, step, disabled = false, suffix, className, normalize, onCommit }: MatrixNumberInputProps) {
  const displayValue = value === null ? "" : String(value);
  const [draft, setDraft] = useState(displayValue);
  const skipNextCommit = useRef(false);

  useEffect(() => setDraft(displayValue), [displayValue]);

  const commit = () => {
    if (skipNextCommit.current) { skipNextCommit.current = false; return; }
    if (disabled) return;
    const normalized = normalize(draft);
    setDraft(String(normalized));
    onCommit(normalized);
  };

  const reset = () => {
    skipNextCommit.current = true;
    setDraft(displayValue);
  };

  return <span className={`matrix-number-control${suffix ? " has-suffix" : ""}${className ? ` ${className}` : ""}`}>
    <input aria-label={ariaLabel} type="number" min={min} max={max} step={step} inputMode={step % 1 ? "decimal" : "numeric"} disabled={disabled} value={draft} placeholder={placeholder} onChange={event => setDraft(event.target.value)} onBlur={commit} onKeyDown={event => {
      if (event.key === "Enter") event.currentTarget.blur();
      if (event.key === "Escape") { event.preventDefault(); reset(); event.currentTarget.blur(); }
    }} />
    {suffix && <span aria-hidden="true">{suffix}</span>}
  </span>;
}

function TableHeader({ children, help }: { children: React.ReactNode; help: string }) {
  return <span className="matrix-table-header"><span>{children}</span><HelpTip label={typeof children === "string" ? children : "esta coluna"}>{help}</HelpTip></span>;
}

export function CoreMatrix({ rows: allRows, years, parameters, subtitle, onRowChange, readOnly = false }: CoreMatrixProps) {
  const [filter, setFilter] = useState<"Todas" | OpportunityCoreRow["segment"]>("Todas");
  const rows = allRows.filter(row => filter === "Todas" || row.segment === filter);
  const segments = Array.from(new Set(allRows.map(row => row.segment)));
  const coreProducts = Object.values(parameters.products).filter(product => product.category === "core" && product.active);
  const withCore = allRows.filter(row => row.coreProductId).length;
  const withoutCore = allRows.length - withCore;
  const visibleYears = Math.max(1, Math.min(10, Math.round(years || 1)));
  const normalizeStudents = (value: string) => Math.max(0, Math.round(Number(value) || 0));
  const normalizeDisciplines = (value: string) => Math.max(1, Math.round(Number(value) || 1));
  const normalizeDiscount = (value: string) => Math.round(clamp(Number(value) || 0, 0, 70) * 10) / 10;
  const editable = !readOnly && Boolean(onRowChange);
  const changeCore = (row: OpportunityCoreRow, coreProductId: string) => onRowChange?.(row.id, {
    coreProductId,
    disciplines: coreProductId === "livros" ? Math.max(1, row.disciplines) : row.disciplines,
  });
  const discountChange = (row: OpportunityCoreRow, year: number, value: number) => {
    const discounts = [...row.discounts];
    discounts[year] = value;
    onRowChange?.(row.id, { discounts });
  };
  const productOptions = (row: OpportunityCoreRow) => coreProducts.map(product => {
    const available = product.availableSegments.includes(row.segment);
    return <option value={product.id} disabled={!available} key={product.id}>{product.name}{available ? "" : " — indisponível"}</option>;
  });
  const productHelp = "Selecione um produto Core ativo e compatível com o segmento. Itens indisponíveis permanecem visíveis para consulta, mas não podem ser escolhidos.";
  const studentsHelp = "Informe a quantidade de alunos deste cenário. O valor deve ser um número inteiro igual ou maior que zero.";
  const disciplinesHelp = "Este campo é usado somente quando o produto Livros está selecionado. Informe ao menos uma disciplina.";
  const productName = (row: OpportunityCoreRow) => row.coreProductId ? parameters.products[row.coreProductId]?.name ?? row.coreProductId : "Sem produto Core";
  const formatStudents = (value: number) => value.toLocaleString("pt-BR");
  const formatDiscount = (value: number) => `${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

  return <section className="core-matrix-panel" aria-label="Matriz de produtos core">
    <header>
      <div>
        <b>Matriz de Core</b>
        <small>{subtitle}</small>
      </div>
      <div className="core-matrix-summary" aria-label="Resumo da matriz">
        <span><b>{allRows.length}</b><small>Séries</small></span>
        <span><b>{withCore}</b><small>Com Core</small></span>
        <span><b>{withoutCore}</b><small>Sem Core</small></span>
      </div>
    </header>
    <div className="matrix-toolbar" aria-label="Filtrar séries por segmento">
      <div>
        <button type="button" className={filter === "Todas" ? "active" : ""} aria-pressed={filter === "Todas"} onClick={() => setFilter("Todas")}>Todas</button>
        {segments.map(segment => <button type="button" className={filter === segment ? "active" : ""} aria-pressed={filter === segment} key={segment} onClick={() => setFilter(segment)}>{coreSegmentLabel(segment)}</button>)}
      </div>
      <small>{rows.length} {rows.length === 1 ? "série visível" : "séries visíveis"}</small>
    </div>
    {readOnly && <p className="matrix-readonly-note" role="status">{withCore ? "Visualização somente leitura. Para alterar a Matriz de Core, acesse a aba Produtos da oportunidade." : "Nenhum produto Core foi configurado. Acesse a aba Produtos da oportunidade para montar a Matriz de Core."}</p>}
    <div className="matrix-legend" aria-label="Legenda de disponibilidade">
      <span><i /> Produto disponível</span>
      <span><i className="blocked" /> Produto indisponível para o segmento</span>
    </div>
    <div className="core-table-wrap">
      <table className="core-table">
        <thead><tr>
          <th scope="col"><TableHeader help="Confira a série e o segmento atendido antes de configurar os produtos.">Série</TableHeader></th>
          <th scope="col"><TableHeader help={studentsHelp}>Alunos</TableHeader></th>
          <th scope="col"><TableHeader help={productHelp}>Produto Core</TableHeader></th>
          <th scope="col"><TableHeader help={disciplinesHelp}>Disciplinas</TableHeader></th>
          {Array.from({ length: visibleYears }, (_, year) => <th scope="col" key={year}><TableHeader help={`Desconto aplicado no ano ${year + 1} do contrato. Informe de 0% a 70%, em passos de 0,1%.`}>Desconto A{year + 1}</TableHeader></th>)}
        </tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <td><b>{row.grade}</b><small>{coreSegmentLabel(row.segment)}</small></td>
          <td>{editable ? <MatrixNumberInput ariaLabel={`Alunos — ${row.grade}`} value={row.students} placeholder="Ex.: 120" min={0} step={1} className="matrix-students-input" normalize={normalizeStudents} onCommit={students => onRowChange?.(row.id, { students })} /> : <span className="matrix-readonly-value">{formatStudents(row.students)}</span>}</td>
          <td>{editable ? <select aria-label={`Produto Core — ${row.grade}`} value={row.coreProductId} onChange={event => changeCore(row, event.target.value)}><option value="">Selecione um produto Core</option>{productOptions(row)}</select> : <span className={`matrix-readonly-value matrix-product-value${row.coreProductId ? "" : " empty"}`}>{productName(row)}</span>}</td>
          <td>{editable ? <MatrixNumberInput ariaLabel={`Disciplinas — ${row.grade}`} value={row.coreProductId === "livros" ? row.disciplines : null} placeholder="Ex.: 3" min={1} step={1} disabled={row.coreProductId !== "livros"} className="matrix-disciplines-input" normalize={normalizeDisciplines} onCommit={disciplines => onRowChange?.(row.id, { disciplines })} /> : <span className={`matrix-readonly-value${row.coreProductId === "livros" ? "" : " empty"}`}>{row.coreProductId === "livros" ? `${row.disciplines} ${row.disciplines === 1 ? "disciplina" : "disciplinas"}` : "—"}</span>}</td>
          {Array.from({ length: visibleYears }, (_, year) => <td key={year}>{editable ? <MatrixNumberInput ariaLabel={`Desconto ano ${year + 1} — ${row.grade}`} value={row.discounts[year] ?? 0} placeholder="Ex.: 10" min={0} max={70} step={0.1} suffix="%" className="matrix-discount-input" normalize={normalizeDiscount} onCommit={discount => discountChange(row, year, discount)} /> : <span className="matrix-readonly-value">{formatDiscount(row.discounts[year] ?? 0)}</span>}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="core-mobile-cards">{rows.map(row => <article key={row.id}>
      <header><b>{row.grade}</b><small>{coreSegmentLabel(row.segment)}</small></header>
      {editable ? <><label><MatrixFieldLabel help={studentsHelp}>Alunos</MatrixFieldLabel><MatrixNumberInput ariaLabel={`Alunos mobile — ${row.grade}`} value={row.students} placeholder="Ex.: 120" min={0} step={1} normalize={normalizeStudents} onCommit={students => onRowChange?.(row.id, { students })} /></label>
      <label><MatrixFieldLabel help={productHelp}>Produto Core</MatrixFieldLabel><select aria-label={`Produto Core mobile — ${row.grade}`} value={row.coreProductId} onChange={event => changeCore(row, event.target.value)}><option value="">Selecione um produto Core</option>{productOptions(row)}</select></label>
      <label><MatrixFieldLabel help={disciplinesHelp}>Disciplinas</MatrixFieldLabel><MatrixNumberInput ariaLabel={`Disciplinas mobile — ${row.grade}`} value={row.coreProductId === "livros" ? row.disciplines : null} placeholder="Ex.: 3" min={1} step={1} disabled={row.coreProductId !== "livros"} normalize={normalizeDisciplines} onCommit={disciplines => onRowChange?.(row.id, { disciplines })} /></label>
      {Array.from({ length: visibleYears }, (_, year) => <label key={year}><MatrixFieldLabel help={`Desconto aplicado no ano ${year + 1} do contrato. Informe de 0% a 70%, em passos de 0,1%.`}>Desconto A{year + 1}</MatrixFieldLabel><MatrixNumberInput ariaLabel={`Desconto ano ${year + 1} mobile — ${row.grade}`} value={row.discounts[year] ?? 0} placeholder="Ex.: 10" min={0} max={70} step={0.1} suffix="%" normalize={normalizeDiscount} onCommit={discount => discountChange(row, year, discount)} /></label>)}</> : <><div className="matrix-readonly-field"><MatrixFieldLabel help={studentsHelp}>Alunos</MatrixFieldLabel><span>{formatStudents(row.students)}</span></div>
      <div className="matrix-readonly-field"><MatrixFieldLabel help={productHelp}>Produto Core</MatrixFieldLabel><span className={row.coreProductId ? "" : "empty"}>{productName(row)}</span></div>
      <div className="matrix-readonly-field"><MatrixFieldLabel help={disciplinesHelp}>Disciplinas</MatrixFieldLabel><span className={row.coreProductId === "livros" ? "" : "empty"}>{row.coreProductId === "livros" ? `${row.disciplines} ${row.disciplines === 1 ? "disciplina" : "disciplinas"}` : "—"}</span></div>
      {Array.from({ length: visibleYears }, (_, year) => <div className="matrix-readonly-field" key={year}><MatrixFieldLabel help={`Desconto aplicado no ano ${year + 1} do contrato. Informe de 0% a 70%, em passos de 0,1%.`}>Desconto A{year + 1}</MatrixFieldLabel><span>{formatDiscount(row.discounts[year] ?? 0)}</span></div>)}</>}
    </article>)}</div>
  </section>;
}
