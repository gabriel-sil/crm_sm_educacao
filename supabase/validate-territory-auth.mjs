import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY;
const email = process.env.TERRITORY_VALIDATION_EMAIL;
const password = process.env.TERRITORY_VALIDATION_PASSWORD;

if (!url || !key || !email || !password) {
  throw new Error("Defina as variáveis do Supabase e as credenciais do usuário de validação.");
}

const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const auth = await client.auth.signInWithPassword({ email, password });
if (auth.error) throw new Error(`Autenticação de validação recusada: ${auth.error.message}`);

try {
  const territoryResult = await client.rpc("listar_territorios_cadastro_mestre", {
    p_busca: null,
    p_limite: 1,
    p_deslocamento: 0,
  });
  if (territoryResult.error) throw territoryResult.error;
  const territory = territoryResult.data?.[0]?.territorio;
  if (!territory) throw new Error("Nenhum território foi retornado pela API de cadastro mestre.");

  const update = await client.rpc("salvar_cadastro_territorio_cadastro_mestre", {
    p_territorio: {
      id: territory.id,
      codigo: territory.codigo,
      nome: territory.nome,
      regiao_comercial_id: territory.regiao_comercial_id,
      vertical_negocio_id: territory.vertical_negocio_id,
    },
  });
  if (update.error) throw update.error;

  const duplicate = await client.rpc("salvar_cadastro_territorio_cadastro_mestre", {
    p_territorio: {
      codigo: territory.codigo,
      nome: `${territory.nome} — validação de duplicidade`,
      regiao_comercial_id: territory.regiao_comercial_id,
      vertical_negocio_id: territory.vertical_negocio_id,
    },
  });
  if (!duplicate.error || duplicate.error.code !== "23505") {
    throw new Error("A API de territórios não bloqueou o código duplicado.");
  }

  console.log("OK: consulta e edição autenticadas pela API de territórios confirmadas");
  console.log("OK: a API bloqueia código de território duplicado");
} finally {
  await client.auth.signOut();
}
