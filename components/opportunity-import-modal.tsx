"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload, X } from "lucide-react";
import {
  parseOpportunityImportXlsx,
  type OpportunityImportIssue,
  type OpportunityImportRow,
  type OpportunityImportValidation,
} from "../lib/opportunity-import";
import { normalizeRepositoryError, repositoryErrorRecoveryGuidance } from "../lib/repository-error";
import { useOpportunities } from "./opportunities-app";
import { ImportStatusTooltip } from "./import-status-tooltip";

const fileSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function OpportunityImportModal({ close }: { close: () => void }) {
  const { validateOpportunityImport, importOpportunities } = useOpportunities();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [rows, setRows] = useState<OpportunityImportRow[]>([]);
  const [issues, setIssues] = useState<OpportunityImportIssue[]>([]);
  const [validation, setValidation] = useState<OpportunityImportValidation>();
  const [duplicates, setDuplicates] = useState(0);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState("");
  const [imported, setImported] = useState<number>();

  useEffect(() => {
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) close(); };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [busy, close]);

  const read = async (selected?: File) => {
    if (!selected) return;
    setFile(selected); setRows([]); setIssues([]); setValidation(undefined); setDuplicates(0); setMessage(""); setImported(undefined);
    setBusy(true);
    try {
      const parsed = await parseOpportunityImportXlsx(selected);
      setRows(parsed.rows); setIssues(parsed.issues); setDuplicates(parsed.duplicates);
      if (!parsed.issues.length) setValidation(await validateOpportunityImport(parsed.rows));
    } catch (cause) {
      const error = normalizeRepositoryError(cause, "validação da importação");
      setMessage(`Não foi possível validar o arquivo. ${repositoryErrorRecoveryGuidance(error, error.source)}${error.code ? ` Referência técnica: ${error.code}.` : ""}`);
    } finally { setBusy(false); }
  };
  const submit = async () => {
    if (!validation?.valido || !validation.novas || busy || !file) return;
    setBusy(true); setMessage("");
    try {
      const result = await importOpportunities(rows, file.name);
      setValidation(result);
      if (result.sucesso) setImported(result.importadas);
      else setMessage("A importação não foi executada. Revise as pendências e valide novamente.");
    } catch (cause) {
      const error = normalizeRepositoryError(cause, "importação de oportunidades");
      setMessage(`Nenhuma oportunidade foi gravada. ${repositoryErrorRecoveryGuidance(error, error.source)}${error.code ? ` Referência técnica: ${error.code}.` : ""}`);
    } finally { setBusy(false); }
  };
  const validationIssues = validation?.linhas.flatMap(line => line.erros) ?? [];
  const warnings = validation?.linhas.flatMap(line => line.avisos) ?? [];
  const shownIssues = issues.length ? issues : validationIssues;

  return <div className="school-import-backdrop" onMouseDown={() => !busy && close()}>
    <section className="school-import-modal" role="dialog" aria-modal="true" aria-labelledby="opportunity-import-title" onMouseDown={event => event.stopPropagation()}>
      <header><div className="school-import-title-icon"><FileSpreadsheet size={20} /></div><div><span>IMPORTAÇÃO EM MASSA</span><h2 id="opportunity-import-title">Importar oportunidades</h2></div><button className="school-import-close" onClick={close} disabled={busy} aria-label="Fechar"><X size={19} /></button></header>
      <main>
        {imported !== undefined ? <div className="school-import-success"><CheckCircle2 size={30} /><h3>Importação concluída</h3><p>{imported} {imported === 1 ? "oportunidade foi registrada" : "oportunidades foram registradas"}. {validation?.ignoradas ? `${validation.ignoradas} linhas foram ignoradas.` : ""}</p></div> : <>
          <button className={`school-import-dropzone ${dragging ? "dragging" : ""}`} onClick={() => inputRef.current?.click()} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); void read(event.dataTransfer.files[0]); }} disabled={busy}><Upload size={22} /><b>{file ? file.name : "Selecione ou arraste a planilha XLSX"}</b><span>{file ? fileSize(file.size) : "Até 5 MB e 10.000 linhas"}</span></button>
          <input ref={inputRef} className="school-import-file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={event => void read(event.target.files?.[0])} />
          {busy && <div className="school-import-loading"><i /><span>{validation ? "Importando oportunidades..." : "Validando planilha..."}</span></div>}
          {validation && !busy && <div className="school-import-counts"><ImportStatusTooltip label="Novas" value={validation.novas}>Oportunidades aptas a entrar nas pipelines. O território será criado quando o código ainda não existir.</ImportStatusTooltip><ImportStatusTooltip label="Ignoradas" value={validation.ignoradas}>Linhas sem campos obrigatórios, SIC sem escola ativa ou combinações que já foram importadas. Nada delas será gravado.</ImportStatusTooltip><ImportStatusTooltip label="Inválidas" value={validation.invalidas} invalid={Boolean(validation.invalidas)}>Problemas que impedem a execução transacional do lote.</ImportStatusTooltip></div>}
          {duplicates > 0 && <div className="school-import-message"><AlertCircle size={16} />{duplicates} {duplicates === 1 ? "linha idêntica foi consolidada" : "linhas idênticas foram consolidadas"} antes da validação.</div>}
          {message && <div className="school-import-message"><AlertCircle size={16} />{message}</div>}
          {shownIssues.length > 0 && <section className="school-import-errors"><header><b>Pendências que serão ignoradas</b><span>{shownIssues.length} {shownIssues.length === 1 ? "linha" : "linhas"}</span></header><div>{shownIssues.slice(0, 40).map((issue, index) => <p key={`${issue.linha}-${issue.campo}-${index}`}><b>{issue.linha ? `Linha ${issue.linha}` : "Arquivo"}</b><span>{issue.campo}</span>{issue.mensagem}</p>)}</div>{shownIssues.length > 40 && <small>Mais {shownIssues.length - 40} pendências não exibidas.</small>}</section>}
          {warnings.length > 0 && <section className="school-import-errors school-import-warnings"><header><b>Avisos importáveis</b><span>{validation?.avisos_total ?? warnings.length} {(validation?.avisos_total ?? warnings.length) === 1 ? "aviso" : "avisos"}</span></header><div>{warnings.slice(0, 40).map((warning, index) => <p key={`${warning.linha}-${warning.campo}-${index}`}><b>Linha {warning.linha}</b><span>{warning.campo}</span>{warning.mensagem}</p>)}</div></section>}
          {validation && <section className="school-import-preview"><header><b>Prévia</b><span>Primeiras {Math.min(8, validation.linhas.length)} linhas</span></header><div className="school-import-preview-table"><div className="school-import-preview-row heading"><span>Linha</span><span>Escola</span><span>Status</span></div>{validation.linhas.slice(0, 8).map(line => <div className="school-import-preview-row" key={line.linha}><span>{line.linha}</span><span>{line.nome_escola || "—"}</span><span><i className={line.status.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "")}>{line.status}</i></span></div>)}</div></section>}
          <details className="school-import-rules"><summary>Como a importação funciona</summary><div><p><b>Vínculo obrigatório:</b> cada oportunidade é ligada à escola pelo SIC.</p><p><b>Território:</b> pertence à oportunidade e não altera o vínculo comercial da escola.</p><p><b>Responsável:</b> usa o responsável comercial ativo da escola; na ausência, usa Administrador CRM.</p><p><b>Segurança:</b> somente administradores de dados mestres podem confirmar; a gravação é transacional e idempotente.</p></div></details>
        </>}
      </main>
      <footer>{imported !== undefined ? <button className="dark-button" onClick={close}>Concluir</button> : <><button className="secondary-button" onClick={close} disabled={busy}>Cancelar</button><button className="excel-button" onClick={submit} disabled={busy || !validation?.valido || !validation.novas}>Importar {validation?.novas ? `${validation.novas} ${validation.novas === 1 ? "oportunidade" : "oportunidades"}` : ""}</button></>}</footer>
    </section>
  </div>;
}
