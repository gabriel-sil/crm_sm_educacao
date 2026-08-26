export const SCHOOL_IMPORT_TEMPLATE_VERSION = "1";
export const SCHOOL_IMPORT_MAX_BYTES = 5 * 1024 * 1024;
export const SCHOOL_IMPORT_MAX_ROWS = 500;
export const SCHOOL_IMPORT_TEMPLATE_FILENAME = "modelo_importacao_escolas_v1.csv";

export const schoolImportColumns = [
  "versao_template",
  "nome_escola",
  "razao_social",
  "nome_fantasia",
  "cnpj",
  "codigo_sic",
  "codigo_mec",
  "segmento_educacional",
  "porte",
  "site",
  "situacao_cadastro",
  "pertence_rede",
  "codigo_rede",
  "segmento_comercial",
  "faixa_alunos",
  "nec",
  "provincia",
  "confissao",
  "classe_matriz",
  "oportunidade_mapeada",
  "abertura_ftd",
  "plano_acao_ia",
  "pontuacao_comercial",
  "pontuacao_total",
  "pontuacao_saude",
  "potencial",
  "temperatura_relacionamento",
  "sinal_risco",
  "potencial_crescimento",
  "conta_estrategica",
  "tipo_carteira",
  "receita_liquida_atual",
  "ativacao_sm_direto",
  "experiencia_ecos",
  "estande_bett",
  "patrocinado_bett",
  "validacao_pendente",
  "cep",
  "uf",
  "municipio",
  "logradouro",
  "numero_logradouro",
  "bairro",
  "ano_letivo",
  "alunos_educacao_infantil",
  "alunos_fundamental_anos_iniciais",
  "alunos_fundamental_anos_finais",
  "alunos_ensino_medio",
  "codigo_territorio",
  "matricula_consultor",
  "nome_contato",
  "cargo_contato",
  "papel_relacionamento_contato",
  "telefone_contato",
  "email_contato",
  "estrategia",
] as const;

export type SchoolImportColumn = typeof schoolImportColumns[number];
export type SchoolImportRow = Record<SchoolImportColumn, string> & {
  linha: number;
  /** Chave técnica estável. Não faz parte do CSV e impede duplicação ao repetir um lote. */
  chave_origem_importacao?: string;
};

export type SchoolImportIssue = {
  linha: number;
  campo: string;
  mensagem: string;
};

export type SchoolImportLineValidation = {
  linha: number;
  status: "Nova" | "Ignorada" | "Inválida";
  nome_escola: string;
  escola_existente_id?: string | null;
  erros: SchoolImportIssue[];
  avisos: SchoolImportIssue[];
  pendente: boolean;
};

export type SchoolImportValidation = {
  valido: boolean;
  total: number;
  novas: number;
  ignoradas: number;
  invalidas: number;
  pendentes: number;
  avisos_total: number;
  linhas: SchoolImportLineValidation[];
};

export type SchoolImportResult = SchoolImportValidation & {
  sucesso: boolean;
  importadas: number;
};

export type ParsedSchoolImport = {
  rows: SchoolImportRow[];
  issues: SchoolImportIssue[];
  delimiter: ";" | ",";
};

type ParsedRecord = { values: string[]; line: number };

function delimiterFor(text: string): ";" | "," {
  let quoted = false;
  let semicolons = 0;
  let commas = 0;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') index += 1;
      else quoted = !quoted;
    } else if (!quoted && (character === "\r" || character === "\n")) break;
    else if (!quoted && character === ";") semicolons += 1;
    else if (!quoted && character === ",") commas += 1;
  }
  return semicolons >= commas && semicolons > 0 ? ";" : ",";
}

function parseRecords(text: string, delimiter: ";" | ",") {
  const records: ParsedRecord[] = [];
  const issues: SchoolImportIssue[] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;
  let line = 1;
  let recordLine = 1;

  const finishRecord = () => {
    record.push(field);
    if (record.some(value => value.trim() !== "")) records.push({ values: record, line: recordLine });
    record = [];
    field = "";
    recordLine = line + 1;
  };

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else quoted = !quoted;
      continue;
    }
    if (!quoted && character === delimiter) {
      record.push(field);
      field = "";
      continue;
    }
    if (!quoted && (character === "\n" || character === "\r")) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      finishRecord();
      line += 1;
      continue;
    }
    if (character === "\n") line += 1;
    field += character;
  }
  if (quoted) issues.push({ linha: recordLine, campo: "arquivo", mensagem: "Há um campo entre aspas que não foi fechado." });
  if (field !== "" || record.length > 0) finishRecord();
  return { records, issues };
}

export function parseSchoolImportCsv(text: string, sizeInBytes = new TextEncoder().encode(text).byteLength): ParsedSchoolImport {
  const delimiter = delimiterFor(text.replace(/^\uFEFF/, ""));
  const issues: SchoolImportIssue[] = [];
  if (sizeInBytes > SCHOOL_IMPORT_MAX_BYTES) {
    issues.push({ linha: 0, campo: "arquivo", mensagem: "O arquivo deve ter no máximo 5 MB." });
    return { rows: [], issues, delimiter };
  }

  const parsed = parseRecords(text.replace(/^\uFEFF/, ""), delimiter);
  issues.push(...parsed.issues);
  const [headerRecord, ...dataRecords] = parsed.records;
  if (!headerRecord) {
    issues.push({ linha: 1, campo: "arquivo", mensagem: "O CSV está vazio." });
    return { rows: [], issues, delimiter };
  }

  const headers = headerRecord.values.map(value => value.trim().toLocaleLowerCase("pt-BR"));
  const duplicates = headers.filter((header, index) => header && headers.indexOf(header) !== index);
  [...new Set(duplicates)].forEach(header => issues.push({ linha: headerRecord.line, campo: header, mensagem: "O cabeçalho está repetido." }));
  schoolImportColumns.filter(column => !headers.includes(column)).forEach(column => issues.push({ linha: headerRecord.line, campo: column, mensagem: "Cabeçalho obrigatório ausente." }));
  headers.filter(header => header && !schoolImportColumns.includes(header as SchoolImportColumn)).forEach(header => issues.push({ linha: headerRecord.line, campo: header, mensagem: "Cabeçalho não reconhecido. Use o modelo oficial." }));

  if (dataRecords.length > SCHOOL_IMPORT_MAX_ROWS) {
    issues.push({ linha: 0, campo: "arquivo", mensagem: "O arquivo deve conter no máximo 500 escolas." });
  }
  if (!dataRecords.length) issues.push({ linha: 0, campo: "arquivo", mensagem: "Inclua pelo menos uma escola abaixo do cabeçalho." });

  const rows: SchoolImportRow[] = [];
  if (!issues.some(issue => issue.linha === headerRecord.line || issue.campo === "arquivo")) {
    dataRecords.slice(0, SCHOOL_IMPORT_MAX_ROWS).forEach(item => {
      if (item.values.length !== headers.length) {
        issues.push({ linha: item.line, campo: "linha", mensagem: `A linha possui ${item.values.length} colunas; o cabeçalho possui ${headers.length}.` });
        return;
      }
      const row = Object.fromEntries(headers.map((header, index) => [header, item.values[index]?.trim() ?? ""])) as Record<SchoolImportColumn, string>;
      if (row.versao_template !== SCHOOL_IMPORT_TEMPLATE_VERSION) {
        issues.push({ linha: item.line, campo: "versao_template", mensagem: `Use a versão ${SCHOOL_IMPORT_TEMPLATE_VERSION} do modelo.` });
      }
      rows.push({ ...row, linha: item.line });
    });
  }
  return { rows, issues, delimiter };
}

export function buildSchoolImportTemplate() {
  return `\uFEFF${schoolImportColumns.join(";")}\r\n`;
}

export async function schoolImportFileHash(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.replace(/^\uFEFF/, "")));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

export function attachSchoolImportOrigin(rows: SchoolImportRow[], fileHash: string): SchoolImportRow[] {
  return rows.map(row => ({ ...row, chave_origem_importacao: `${fileHash}:${row.linha}` }));
}
