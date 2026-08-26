import fs from "node:fs";
import * as XLSX from "xlsx";
import { createClient } from "@supabase/supabase-js";

const config = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).flatMap(line => {
  const index = line.indexOf("=");
  return index > 0 && !line.startsWith("#") ? [[line.slice(0, index).trim(), line.slice(index + 1).trim()]] : [];
}));
const fold = value => String(value ?? "").trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
const code = value => String(value ?? "").trim().replace(/\s+/g, " ").toLocaleUpperCase("pt-BR");
const stage = {
  "nao iniciada": "proposta", diagnostico: "negociacao", "validacao pedagogica": "contrato",
  "proposta comercial": "ganho", negociacao: "perdido", "aguardando assinatura": "aguardando_assinatura",
  "contrato assinado": "contrato_assinado", "declinado / perdido": "declinado_perdido",
};
const file = "C:\\Users\\GSOLIVEIRA\\Downloads\\Oportunidades.xlsx";
const book = XLSX.read(fs.readFileSync(file));
const sheet = book.Sheets.Planilha1 ?? book.Sheets[book.SheetNames[0]];
const cells = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: false });
const headers = cells[0].map(fold);
const required = ["sic", "tipo de carteira", "fase do pipeline", "codigo"];
if (required.some(name => !headers.includes(name)) || headers.some(name => name && !required.includes(name))) throw new Error("Cabeçalhos da planilha não correspondem ao modelo de oportunidades.");
const positions = Object.fromEntries(headers.map((name, index) => [name, index]));
const keys = new Set();
const rows = cells.slice(1).flatMap((record, offset) => {
  if (!record.some(value => String(value ?? "").trim())) return [];
  const sic = code(record[positions.sic]);
  const tipo_carteira = fold(record[positions["tipo de carteira"]]) === "prospeccao" ? "prospecting" : fold(record[positions["tipo de carteira"]]) === "base" ? "base" : "";
  const fase_pipeline = stage[fold(record[positions["fase do pipeline"]])] ?? "";
  const codigo_territorio = code(record[positions.codigo]);
  const signature = [sic, tipo_carteira, fase_pipeline, codigo_territorio].join("\u001f");
  if (keys.has(signature)) return [];
  keys.add(signature);
  return [{ linha: offset + 2, sic, tipo_carteira, fase_pipeline, codigo_territorio, chave_origem_importacao: `xlsx-oportunidade:v1:${signature}` }];
});
const client = createClient(config.NEXT_PUBLIC_SUPABASE_URL, config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
const auth = await client.auth.signInWithPassword({ email: "admin@crm.edu.br", password: "crm-demo-2026" });
if (auth.error) throw new Error(`Não foi possível autenticar o administrador para a carga: ${auth.error.message}`);
console.log(JSON.stringify({ etapa: "autenticado", enviadas: rows.length }));
const validation = await client.rpc("validar_importacao_oportunidades", { p_linhas: rows });
if (validation.error) throw new Error(`A pré-validação remota falhou: ${validation.error.message}`);
if (!validation.data?.valido) throw new Error("A pré-validação bloqueou o lote; nenhuma oportunidade foi gravada.");
if (process.env.VALIDATE_ONLY === "1") {
  console.log(JSON.stringify({ enviadas: rows.length, pre_validacao: { novas: validation.data.novas, ignoradas: validation.data.ignoradas, avisos: validation.data.avisos_total } }));
  process.exit(0);
}
console.log(JSON.stringify({ etapa: "pre_validado", novas: validation.data.novas, ignoradas: validation.data.ignoradas }));
const batchSize = Number(process.env.IMPORT_BATCH_SIZE ?? 0);
if (batchSize > 0) {
  let total = 0;
  for (let index = 0; index < rows.length; index += batchSize) {
    const part = rows.slice(index, index + batchSize);
    const imported = await client.rpc("importar_oportunidades", { p_linhas: part, p_nome_arquivo: "Oportunidades.xlsx" });
    if (imported.error) throw new Error(`O bloco ${index / batchSize + 1} falhou: ${imported.error.message}`);
    total += Number(imported.data?.importadas ?? 0);
    console.log(JSON.stringify({ etapa: "bloco_importado", bloco: index / batchSize + 1, importadas_bloco: imported.data?.importadas ?? 0, total }));
  }
  console.log(JSON.stringify({ enviadas: rows.length, pre_validacao: { novas: validation.data.novas, ignoradas: validation.data.ignoradas, avisos: validation.data.avisos_total }, resultado: { sucesso: true, importadas: total } }));
} else {
  const imported = await client.rpc("importar_oportunidades", { p_linhas: rows, p_nome_arquivo: "Oportunidades.xlsx" });
  if (imported.error) throw new Error(`A importação remota falhou: ${imported.error.message}`);
  console.log(JSON.stringify({ enviadas: rows.length, pre_validacao: { novas: validation.data.novas, ignoradas: validation.data.ignoradas, avisos: validation.data.avisos_total }, resultado: { sucesso: imported.data?.sucesso, importadas: imported.data?.importadas, ignoradas: imported.data?.ignoradas, lote: imported.data?.lote_importacao_id } }));
}
