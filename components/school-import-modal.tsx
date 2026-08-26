"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload, X } from "lucide-react";
import {
  attachSchoolImportOrigin,
  parseSchoolImportCsv,
  schoolImportFileHash,
  type SchoolImportIssue,
  type SchoolImportRow,
  type SchoolImportValidation,
} from "../lib/school-import";
import { normalizeRepositoryError, repositoryErrorRecoveryGuidance } from "../lib/repository-error";
import { useOpportunities } from "./opportunities-app";
import { ImportStatusTooltip } from "./import-status-tooltip";
import { SCHOOL_STRATEGIES } from "../lib/data";

const fileSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function SchoolImportModal({ close }: { close: () => void }) {
  const { master, validateSchoolImport, importSchools } = useOpportunities();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [rows, setRows] = useState<SchoolImportRow[]>([]);
  const [issues, setIssues] = useState<SchoolImportIssue[]>([]);
  const [validation, setValidation] = useState<SchoolImportValidation>();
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
    setFile(selected); setRows([]); setValidation(undefined); setIssues([]); setMessage(""); setImported(undefined);
    if (!selected.name.toLocaleLowerCase().endsWith(".csv")) {
      setIssues([{ linha: 0, campo: "arquivo", mensagem: "Selecione um arquivo com extensão .csv." }]);
      return;
    }
    setBusy(true);
    try {
      const text = await selected.text();
      const parsed = parseSchoolImportCsv(text, selected.size);
      const identifiedRows = parsed.issues.length ? parsed.rows : attachSchoolImportOrigin(parsed.rows, await schoolImportFileHash(text));
      setRows(identifiedRows); setIssues(parsed.issues);
      if (!parsed.issues.length) setValidation(await validateSchoolImport(identifiedRows));
    } catch (cause) {
      const error = normalizeRepositoryError(cause, "validação da importação");
      setMessage(`Não foi possível validar o arquivo. ${repositoryErrorRecoveryGuidance(error, error.source)}${error.code ? ` Referência técnica: ${error.code}.` : ""}`);
    } finally { setBusy(false); }
  };

  const submit = async () => {
    if (!validation?.valido || !validation.novas || busy) return;
    setBusy(true); setMessage("");
    try {
      const result = await importSchools(rows);
      setValidation(result);
      if (result.sucesso) setImported(result.importadas);
      else setMessage("A importação não foi executada. Corrija as linhas indicadas e valide novamente.");
    } catch (cause) {
      const error = normalizeRepositoryError(cause, "importação de escolas");
      setMessage(`Nenhuma escola foi gravada. ${repositoryErrorRecoveryGuidance(error, error.source)}${error.code ? ` Referência técnica: ${error.code}.` : ""}`);
    } finally { setBusy(false); }
  };

  const validationIssues = validation?.linhas.flatMap(line => line.erros) ?? [];
  const validationWarnings = validation?.linhas.flatMap(line => line.avisos) ?? [];
  const shownIssues = issues.length ? issues : validationIssues;
  const activeNetworks = master.networks.filter(network => network.status === "Ativo" && network.type !== "Independente");
  const activeConsultants = master.consultants.filter(consultant => consultant.status === "Ativo");

  return <div className="school-import-backdrop" onMouseDown={() => !busy && close()}>
    <section className="school-import-modal" role="dialog" aria-modal="true" aria-labelledby="school-import-title" onMouseDown={event => event.stopPropagation()}>
      <header><div className="school-import-title-icon"><FileSpreadsheet size={20} /></div><div><span>IMPORTAÇÃO EM MASSA</span><h2 id="school-import-title">Importar escolas</h2></div><button className="school-import-close" onClick={close} disabled={busy} aria-label="Fechar"><X size={19} /></button></header>
      <main>
        {imported !== undefined ? <div className="school-import-success"><CheckCircle2 size={30} /><h3>Importação concluída</h3><p>{imported} {imported === 1 ? "escola foi cadastrada" : "escolas foram cadastradas"}. {validation?.ignoradas ? `${validation.ignoradas} já existentes foram ignoradas.` : ""}</p></div> : <>
          <button
            className={`school-import-dropzone ${dragging ? "dragging" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={event => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => { event.preventDefault(); setDragging(false); void read(event.dataTransfer.files[0]); }}
            disabled={busy}
          ><Upload size={22} /><b>{file ? file.name : "Selecione ou arraste o CSV"}</b><span>{file ? fileSize(file.size) : "Até 5 MB e 500 escolas"}</span></button>
          <input ref={inputRef} className="school-import-file" type="file" accept=".csv,text/csv" onChange={event => void read(event.target.files?.[0])} />

          {busy && <div className="school-import-loading"><i /><span>{validation ? "Importando escolas..." : "Validando arquivo..."}</span></div>}
          {validation && !busy && <div className="school-import-counts"><ImportStatusTooltip label="Novas" value={validation.novas}>Escolas que ainda não existem por chave de origem, CNPJ ou MEC. Podem conter avisos e serão cadastradas como rascunhos quando precisarem de complementação.</ImportStatusTooltip><ImportStatusTooltip label="Pendentes" value={validation.pendentes}>Escolas novas com algum dado provisório, inválido ou omitido. Elas podem ser importadas e ficarão marcadas como “Pendente de validação” para conclusão posterior.</ImportStatusTooltip><ImportStatusTooltip label="Ignoradas" value={validation.ignoradas}>Linhas já importadas pela mesma chave de origem ou correspondentes a uma escola por CNPJ ou MEC. Não são atualizadas nem duplicadas. SIC repetido é permitido e não causa ignoramento.</ImportStatusTooltip><ImportStatusTooltip label="Inválidas" value={validation.invalidas} invalid={Boolean(validation.invalidas)}>Somente problemas estruturais bloqueiam o lote, como versão incompatível ou CNPJ e MEC apontando para escolas diferentes. Nesse caso, nenhuma linha é gravada.</ImportStatusTooltip></div>}
          {message && <div className="school-import-message"><AlertCircle size={16} />{message}</div>}

          {shownIssues.length > 0 && <section className="school-import-errors"><header><b>Corrija o arquivo</b><span>{shownIssues.length} {shownIssues.length === 1 ? "erro" : "erros"}</span></header><div>{shownIssues.slice(0, 40).map((issue, index) => <p key={`${issue.linha}-${issue.campo}-${index}`}><b>{issue.linha ? `Linha ${issue.linha}` : "Arquivo"}</b><span>{issue.campo}</span>{issue.mensagem}</p>)}</div>{shownIssues.length > 40 && <small>Mais {shownIssues.length - 40} erros não exibidos.</small>}</section>}

          {validationWarnings.length > 0 && <section className="school-import-errors school-import-warnings"><header><b>Avisos importáveis</b><span>{validation?.avisos_total ?? validationWarnings.length} {(validation?.avisos_total ?? validationWarnings.length) === 1 ? "aviso" : "avisos"}</span></header><div>{validationWarnings.slice(0, 40).map((issue, index) => <p key={`warning-${issue.linha}-${issue.campo}-${index}`}><b>Linha {issue.linha}</b><span>{issue.campo}</span>{issue.mensagem}</p>)}</div>{validationWarnings.length > 40 && <small>Mais {validationWarnings.length - 40} avisos não exibidos. As escolas serão marcadas como pendentes.</small>}</section>}

          {validation && <section className="school-import-preview"><header><b>Prévia</b><span>Primeiras {Math.min(8, validation.linhas.length)} linhas</span></header><div className="school-import-preview-table"><div className="school-import-preview-row heading"><span>Linha</span><span>Escola</span><span>Status</span></div>{validation.linhas.slice(0, 8).map(line => <div className="school-import-preview-row" key={line.linha}><span>{line.linha}</span><span>{line.nome_escola || "—"}</span><span><i className={line.status.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "")}>{line.status}</i></span></div>)}</div></section>}

          <details className="school-import-rules"><summary>Valores e referências aceitos</summary><div><p><b>Campos incompletos:</b> são aceitos e geram uma escola pendente para complementação posterior.</p><p><b>Sim/Não:</b> NEC, rede e demais decisões. Valor inválido será omitido com aviso.</p><p><b>Segmento comercial:</b> Premium, Intermediário, Popular ou vazio/Não informado.</p><p><b>Estratégia (opcional):</b> {SCHOOL_STRATEGIES.join(", ")}.</p><p><b>Situação:</b> Incluído, Cliente Ativo, Cliente Inativo, Aguardando Exclusão ou Aguardando Inativação. Valor ausente ou inválido será “Incluído”.</p><p><b>Redes:</b> {activeNetworks.map(item => item.code).join(", ") || "nenhuma disponível"}. Código inexistente usa a rede técnica Independente.</p><p><b>Territórios:</b> {master.territories.map(item => item.code).join(", ") || "nenhum disponível"}. Código inexistente não cria vínculo comercial.</p><p><b>Consultores:</b> {activeConsultants.map(item => item.employeeCode).join(", ") || "nenhum disponível"}. Matrícula inexistente não cria vínculo comercial.</p></div></details>
        </>}
      </main>
      <footer>{imported !== undefined ? <button className="dark-button" onClick={close}>Concluir</button> : <><button className="secondary-button" onClick={close} disabled={busy}>Cancelar</button><button className="excel-button" onClick={submit} disabled={busy || !validation?.valido || !validation.novas}>Importar {validation?.novas ? `${validation.novas} ${validation.novas === 1 ? "escola" : "escolas"}` : ""}</button></>}</footer>
    </section>
  </div>;
}
