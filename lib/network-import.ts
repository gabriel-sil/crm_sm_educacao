export const NETWORK_IMPORT_TEMPLATE_VERSION = "1";
export const NETWORK_IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const NETWORK_IMPORT_MAX_ROWS = 500;
export const NETWORK_IMPORT_TEMPLATE_FILENAME = "modelo_importacao_redes_v1.csv";

export const networkImportColumns = [
  "versao_template", "codigo_rede", "nome_rede", "tipo_rede", "congregacao",
  "codigo_municipio", "complemento", "microrregiao", "mesorregiao", "descricao", "observacoes",
] as const;

export type NetworkImportColumn = typeof networkImportColumns[number];
export type NetworkImportRow = Record<NetworkImportColumn, string> & { linha: number };
export type NetworkImportIssue = { linha: number; campo: string; mensagem: string };
export type NetworkImportLineValidation = {
  linha: number;
  status: "Nova" | "Ignorada" | "Inválida";
  nome_rede: string;
  rede_existente_id?: string | null;
  erros: NetworkImportIssue[];
};
export type NetworkImportValidation = {
  valido: boolean;
  total: number;
  novas: number;
  ignoradas: number;
  invalidas: number;
  linhas: NetworkImportLineValidation[];
};
export type NetworkImportResult = NetworkImportValidation & { sucesso: boolean; importadas: number };
export type ParsedNetworkImport = { rows: NetworkImportRow[]; issues: NetworkImportIssue[]; delimiter: ";" | "," };
type ParsedRecord = { values: string[]; line: number };

function delimiterFor(text: string): ";" | "," {
  let quoted = false; let semicolons = 0; let commas = 0;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') { if (quoted && text[index + 1] === '"') index += 1; else quoted = !quoted; }
    else if (!quoted && (character === "\r" || character === "\n")) break;
    else if (!quoted && character === ";") semicolons += 1;
    else if (!quoted && character === ",") commas += 1;
  }
  return semicolons >= commas && semicolons > 0 ? ";" : ",";
}

function parseRecords(text: string, delimiter: ";" | ",") {
  const records: ParsedRecord[] = []; const issues: NetworkImportIssue[] = [];
  let record: string[] = []; let field = ""; let quoted = false; let line = 1; let recordLine = 1;
  const finishRecord = () => { record.push(field); if (record.some(value => value.trim() !== "")) records.push({ values: record, line: recordLine }); record = []; field = ""; recordLine = line + 1; };
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') { if (quoted && text[index + 1] === '"') { field += '"'; index += 1; } else quoted = !quoted; continue; }
    if (!quoted && character === delimiter) { record.push(field); field = ""; continue; }
    if (!quoted && (character === "\n" || character === "\r")) { if (character === "\r" && text[index + 1] === "\n") index += 1; finishRecord(); line += 1; continue; }
    if (character === "\n") line += 1;
    field += character;
  }
  if (quoted) issues.push({ linha: recordLine, campo: "arquivo", mensagem: "Há um campo entre aspas que não foi fechado." });
  if (field !== "" || record.length > 0) finishRecord();
  return { records, issues };
}

export function parseNetworkImportCsv(text: string, sizeInBytes = new TextEncoder().encode(text).byteLength): ParsedNetworkImport {
  const delimiter = delimiterFor(text.replace(/^\uFEFF/, ""));
  const issues: NetworkImportIssue[] = [];
  if (sizeInBytes > NETWORK_IMPORT_MAX_BYTES) return { rows: [], issues: [{ linha: 0, campo: "arquivo", mensagem: "O arquivo deve ter no máximo 5 MB." }], delimiter };
  const parsed = parseRecords(text.replace(/^\uFEFF/, ""), delimiter);
  issues.push(...parsed.issues);
  const [headerRecord, ...dataRecords] = parsed.records;
  if (!headerRecord) return { rows: [], issues: [...issues, { linha: 1, campo: "arquivo", mensagem: "O CSV está vazio." }], delimiter };
  const headers = headerRecord.values.map(value => value.trim().toLocaleLowerCase("pt-BR"));
  const duplicates = headers.filter((header, index) => header && headers.indexOf(header) !== index);
  [...new Set(duplicates)].forEach(header => issues.push({ linha: headerRecord.line, campo: header, mensagem: "O cabeçalho está repetido." }));
  networkImportColumns.filter(column => !headers.includes(column)).forEach(column => issues.push({ linha: headerRecord.line, campo: column, mensagem: "Cabeçalho obrigatório ausente." }));
  headers.filter(header => header && !networkImportColumns.includes(header as NetworkImportColumn)).forEach(header => issues.push({ linha: headerRecord.line, campo: header, mensagem: "Cabeçalho não reconhecido. Use o modelo oficial." }));
  if (dataRecords.length > NETWORK_IMPORT_MAX_ROWS) issues.push({ linha: 0, campo: "arquivo", mensagem: "O arquivo deve conter no máximo 500 redes." });
  if (!dataRecords.length) issues.push({ linha: 0, campo: "arquivo", mensagem: "Inclua pelo menos uma rede abaixo do cabeçalho." });
  const rows: NetworkImportRow[] = [];
  if (!issues.some(issue => issue.linha === headerRecord.line || issue.campo === "arquivo")) dataRecords.slice(0, NETWORK_IMPORT_MAX_ROWS).forEach(item => {
    if (item.values.length !== headers.length) { issues.push({ linha: item.line, campo: "linha", mensagem: `A linha possui ${item.values.length} colunas; o cabeçalho possui ${headers.length}.` }); return; }
    const row = Object.fromEntries(headers.map((header, index) => [header, item.values[index]?.trim() ?? ""])) as Record<NetworkImportColumn, string>;
    if (row.versao_template !== NETWORK_IMPORT_TEMPLATE_VERSION) issues.push({ linha: item.line, campo: "versao_template", mensagem: `Use a versão ${NETWORK_IMPORT_TEMPLATE_VERSION} do modelo.` });
    rows.push({ ...row, linha: item.line });
  });
  return { rows, issues, delimiter };
}

export function buildNetworkImportTemplate() {
  return `\uFEFF${networkImportColumns.join(";")}\r\n`;
}
