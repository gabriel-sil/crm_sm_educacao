import * as XLSX from "xlsx";

export const OPPORTUNITY_IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const OPPORTUNITY_IMPORT_MAX_ROWS = 10_000;

export type OpportunityImportFunnel = "prospecting" | "base";
export type OpportunityImportStage = "proposta" | "negociacao" | "contrato" | "ganho" | "perdido" | "aguardando_assinatura" | "contrato_assinado" | "declinado_perdido";

export type OpportunityImportRow = {
  linha: number;
  sic: string;
  tipo_carteira: OpportunityImportFunnel | "";
  fase_pipeline: OpportunityImportStage | "";
  codigo_territorio: string;
  chave_origem_importacao: string;
};

export type OpportunityImportIssue = { linha: number; campo: string; mensagem: string };
export type OpportunityImportLineValidation = {
  linha: number;
  status: "Nova" | "Ignorada" | "Inválida";
  nome_escola: string;
  erros: OpportunityImportIssue[];
  avisos: OpportunityImportIssue[];
};
export type OpportunityImportValidation = {
  valido: boolean;
  total: number;
  novas: number;
  ignoradas: number;
  invalidas: number;
  avisos_total: number;
  linhas: OpportunityImportLineValidation[];
};
export type OpportunityImportResult = OpportunityImportValidation & { sucesso: boolean; importadas: number };
export type ParsedOpportunityImport = { rows: OpportunityImportRow[]; issues: OpportunityImportIssue[]; duplicates: number };

const fold = (value: unknown) => String(value ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
const normalizedText = (value: unknown) => String(value ?? "").trim().replace(/\s+/g, " ");
const normalizedCode = (value: unknown) => normalizedText(value).toLocaleUpperCase("pt-BR");

const funnelFor = (value: unknown): OpportunityImportRow["tipo_carteira"] => {
  const normalized = fold(value);
  return normalized === "prospeccao" ? "prospecting" : normalized === "base" ? "base" : "";
};

const stageMap: Record<string, OpportunityImportStage> = {
  "nao iniciada": "proposta",
  "diagnostico": "negociacao",
  "validacao pedagogica": "contrato",
  "proposta comercial": "ganho",
  "negociacao": "perdido",
  "aguardando assinatura": "aguardando_assinatura",
  "contrato assinado": "contrato_assinado",
  "declinado / perdido": "declinado_perdido",
};

export const mapOpportunityImportFunnel = funnelFor;
export const mapOpportunityImportStage = (value: unknown): OpportunityImportRow["fase_pipeline"] => stageMap[fold(value)] ?? "";
export const normalizeOpportunityImportHeader = fold;

const expectedHeaders = ["sic", "tipo de carteira", "fase do pipeline", "codigo"];

export function parseOpportunityImportWorkbook(data: ArrayBuffer, sizeInBytes: number): ParsedOpportunityImport {
  const issues: OpportunityImportIssue[] = [];
  if (sizeInBytes > OPPORTUNITY_IMPORT_MAX_BYTES) return { rows: [], duplicates: 0, issues: [{ linha: 0, campo: "arquivo", mensagem: "O arquivo deve ter no máximo 5 MB." }] };
  let sheet: XLSX.WorkSheet | undefined;
  try {
    const workbook = XLSX.read(data, { type: "array" });
    sheet = workbook.Sheets.Planilha1 ?? workbook.Sheets[workbook.SheetNames[0] ?? ""];
  } catch {
    return { rows: [], duplicates: 0, issues: [{ linha: 0, campo: "arquivo", mensagem: "Não foi possível ler o arquivo XLSX." }] };
  }
  const values = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "", raw: false });
  const header = values[0]?.map(normalizeOpportunityImportHeader) ?? [];
  if (!header.length) return { rows: [], duplicates: 0, issues: [{ linha: 1, campo: "arquivo", mensagem: "A planilha está vazia." }] };
  const duplicateHeaders = header.filter((item, index) => item && header.indexOf(item) !== index);
  [...new Set(duplicateHeaders)].forEach(item => issues.push({ linha: 1, campo: item, mensagem: "O cabeçalho está repetido." }));
  expectedHeaders.filter(item => !header.includes(item)).forEach(item => issues.push({ linha: 1, campo: item, mensagem: "Cabeçalho obrigatório ausente." }));
  header.filter(item => item && !expectedHeaders.includes(item)).forEach(item => issues.push({ linha: 1, campo: item, mensagem: "Cabeçalho não reconhecido. Use SIC, Tipo de Carteira, Fase do Pipeline e Código." }));
  const records = values.slice(1).filter(row => row.some(value => normalizedText(value)));
  if (!records.length) issues.push({ linha: 0, campo: "arquivo", mensagem: "Inclua ao menos uma oportunidade abaixo do cabeçalho." });
  if (records.length > OPPORTUNITY_IMPORT_MAX_ROWS) issues.push({ linha: 0, campo: "arquivo", mensagem: "A planilha deve conter no máximo 10.000 linhas." });
  if (issues.length) return { rows: [], duplicates: 0, issues };
  const index = Object.fromEntries(header.map((item, position) => [item, position]));
  const seen = new Set<string>();
  let duplicates = 0;
  const rows = records.slice(0, OPPORTUNITY_IMPORT_MAX_ROWS).flatMap((record, offset) => {
    const linha = offset + 2;
    const sic = normalizedCode(record[index.sic]);
    const tipo_carteira = funnelFor(record[index["tipo de carteira"]]);
    const fase_pipeline = mapOpportunityImportStage(record[index["fase do pipeline"]]);
    const codigo_territorio = normalizedCode(record[index.codigo]);
    const key = [sic, tipo_carteira, fase_pipeline, codigo_territorio].join("\u001f");
    if (seen.has(key)) { duplicates += 1; return []; }
    seen.add(key);
    return [{ linha, sic, tipo_carteira, fase_pipeline, codigo_territorio, chave_origem_importacao: `xlsx-oportunidade:v1:${key}` }];
  });
  return { rows, issues: [], duplicates };
}

export async function parseOpportunityImportXlsx(file: File) {
  if (!file.name.toLocaleLowerCase("pt-BR").endsWith(".xlsx")) return { rows: [], duplicates: 0, issues: [{ linha: 0, campo: "arquivo", mensagem: "Selecione um arquivo com extensão .xlsx." }] } satisfies ParsedOpportunityImport;
  return parseOpportunityImportWorkbook(await file.arrayBuffer(), file.size);
}
