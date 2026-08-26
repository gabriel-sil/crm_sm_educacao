"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload, X } from "lucide-react";
import {
  parseNetworkImportCsv,
  type NetworkImportIssue,
  type NetworkImportRow,
  type NetworkImportValidation,
} from "../lib/network-import";
import { normalizeRepositoryError, repositoryErrorRecoveryGuidance } from "../lib/repository-error";
import { useOpportunities } from "./opportunities-app";
import { ImportStatusTooltip } from "./import-status-tooltip";

const fileSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function NetworkImportModal({ close }: { close: () => void }) {
  const { validateNetworkImport, importNetworks } = useOpportunities();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [rows, setRows] = useState<NetworkImportRow[]>([]);
  const [issues, setIssues] = useState<NetworkImportIssue[]>([]);
  const [validation, setValidation] = useState<NetworkImportValidation>();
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
      const parsed = parseNetworkImportCsv(await selected.text(), selected.size);
      setRows(parsed.rows); setIssues(parsed.issues);
      if (!parsed.issues.length) setValidation(await validateNetworkImport(parsed.rows));
    } catch (cause) {
      const error = normalizeRepositoryError(cause, "validação da importação de redes");
      setMessage(`Não foi possível validar o arquivo. ${repositoryErrorRecoveryGuidance(error, error.source)}${error.code ? ` Referência técnica: ${error.code}.` : ""}`);
    } finally { setBusy(false); }
  };

  const submit = async () => {
    if (!validation?.valido || !validation.novas || busy) return;
    setBusy(true); setMessage("");
    try {
      const result = await importNetworks(rows);
      setValidation(result);
      if (result.sucesso) setImported(result.importadas);
      else setMessage("A importação não foi executada. Corrija as linhas indicadas e valide novamente.");
    } catch (cause) {
      const error = normalizeRepositoryError(cause, "importação de redes");
      setMessage(`Nenhuma rede foi gravada. ${repositoryErrorRecoveryGuidance(error, error.source)}${error.code ? ` Referência técnica: ${error.code}.` : ""}`);
    } finally { setBusy(false); }
  };

  const validationIssues = validation?.linhas.flatMap(line => line.erros) ?? [];
  const shownIssues = issues.length ? issues : validationIssues;
  return <div className="school-import-backdrop" onMouseDown={() => !busy && close()}>
    <section className="school-import-modal" role="dialog" aria-modal="true" aria-labelledby="network-import-title" onMouseDown={event => event.stopPropagation()}>
      <header><div className="school-import-title-icon"><FileSpreadsheet size={20} /></div><div><span>IMPORTAÇÃO EM MASSA</span><h2 id="network-import-title">Importar redes</h2></div><button className="school-import-close" onClick={close} disabled={busy} aria-label="Fechar"><X size={19} /></button></header>
      <main>
        {imported !== undefined ? <div className="school-import-success"><CheckCircle2 size={30} /><h3>Importação concluída</h3><p>{imported} {imported === 1 ? "rede foi cadastrada" : "redes foram cadastradas"}. {validation?.ignoradas ? `${validation.ignoradas} já existentes foram ignoradas.` : ""}</p></div> : <>
          <button className={`school-import-dropzone ${dragging ? "dragging" : ""}`} onClick={() => inputRef.current?.click()} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); void read(event.dataTransfer.files[0]); }} disabled={busy}><Upload size={22} /><b>{file ? file.name : "Selecione ou arraste o CSV"}</b><span>{file ? fileSize(file.size) : "Até 5 MB e 500 redes"}</span></button>
          <input ref={inputRef} className="school-import-file" type="file" accept=".csv,text/csv" onChange={event => void read(event.target.files?.[0])} />
          {busy && <div className="school-import-loading"><i /><span>{validation ? "Importando redes..." : "Validando arquivo..."}</span></div>}
          {validation && !busy && <div className="school-import-counts"><ImportStatusTooltip label="Novas" value={validation.novas}>Linhas completas cujo código ainda não existe no CRM. Somente estas redes serão cadastradas. O botão Importar só é habilitado quando houver ao menos uma rede nova e nenhuma linha inválida.</ImportStatusTooltip><ImportStatusTooltip label="Ignoradas" value={validation.ignoradas}>Linhas cujo código de rede já está cadastrado. Elas não são atualizadas nem duplicadas. Para alterar uma rede existente, abra o cadastro dela no CRM.</ImportStatusTooltip><ImportStatusTooltip label="Inválidas" value={validation.invalidas} invalid={Boolean(validation.invalidas)}>Linhas com dados ausentes ou inválidos. Enquanto existir uma linha inválida, nenhuma rede do arquivo será importada: corrija os erros indicados e valide novamente.</ImportStatusTooltip></div>}
          {message && <div className="school-import-message"><AlertCircle size={16} />{message}</div>}
          {shownIssues.length > 0 && <section className="school-import-errors"><header><b>Corrija o arquivo</b><span>{shownIssues.length} {shownIssues.length === 1 ? "erro" : "erros"}</span></header><div>{shownIssues.slice(0, 40).map((issue, index) => <p key={`${issue.linha}-${issue.campo}-${index}`}><b>{issue.linha ? `Linha ${issue.linha}` : "Arquivo"}</b><span>{issue.campo}</span>{issue.mensagem}</p>)}</div>{shownIssues.length > 40 && <small>Mais {shownIssues.length - 40} erros não exibidos.</small>}</section>}
          {validation && <section className="school-import-preview"><header><b>Prévia</b><span>Primeiras {Math.min(8, validation.linhas.length)} linhas</span></header><div className="school-import-preview-table"><div className="school-import-preview-row heading"><span>Linha</span><span>Rede</span><span>Status</span></div>{validation.linhas.slice(0, 8).map(line => <div className="school-import-preview-row" key={line.linha}><span>{line.linha}</span><span>{line.nome_rede || "—"}</span><span><i className={line.status.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "")}>{line.status}</i></span></div>)}</div></section>}
          <details className="school-import-rules"><summary>Valores aceitos</summary><div><p><b>Obrigatórios:</b> código, nome e tipo de rede.</p><p><b>Situação:</b> todas as redes novas são cadastradas como Ativas.</p><p><b>Existentes:</b> um código já cadastrado é ignorado e não atualiza a rede.</p><p><b>Reservada:</b> a rede técnica Independente não pode ser importada.</p></div></details>
        </>}
      </main>
      <footer>{imported !== undefined ? <button className="dark-button" onClick={close}>Concluir</button> : <><button className="secondary-button" onClick={close} disabled={busy}>Cancelar</button><button className="excel-button" onClick={submit} disabled={busy || !validation?.valido || !validation.novas}>Importar {validation?.novas ? `${validation.novas} ${validation.novas === 1 ? "rede" : "redes"}` : ""}</button></>}</footer>
    </section>
  </div>;
}
