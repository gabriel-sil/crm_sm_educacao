const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error("Defina SUPABASE_URL e SUPABASE_ANON_KEY (ou SUPABASE_SERVICE_ROLE_KEY) antes de validar as relações.");
}

const queries = [
  ["visão 360 de escolas", "v_visao_360_escolas", "*"],
  ["detalhes de oportunidades", "v_detalhes_oportunidades", "*"],
  ["escolas e redes de ensino", "escolas", "id,codigo_escola,quantidade_alunos,rede:redes_ensino!chave_estrangeira_escolas_rede_ensino_id(id,codigo,nome,tipo_rede,congregacao,codigo_municipio,complemento,microrregiao,mesorregiao)"],
  ["escolas e endereços persistidos", "escolas", "id,codigo_escola,enderecos_escolas!chave_estrangeira_enderecos_escolas_escola_id(id,tipo_endereco,cep,uf,municipio,logradouro,numero_logradouro,bairro)"],
  ["escolas e histórico de matrículas", "escolas", "id,codigo_escola,historico_matriculas_escolas!chave_estrangeira_historico_matriculas_escolas_escola_id(id,ano_letivo,quantidade_alunos,segmentos_ensino(codigo,nome))"],
  ["escolas e contatos diretos", "escolas", "id,codigo_escola,contatos!chave_estrangeira_contatos_escola_id(id,nome_completo,cargo,papel_relacionamento,principal,inicio_vigencia,fim_vigencia)"],
  ["simulações e revisões", "simulacoes", "*,revisoes_simulacoes(*)"],
  ["parâmetros, produtos e segmentos", "versoes_parametros_comerciais", "*,condicoes_comerciais_produtos(*,produtos(*,segmentos_elegiveis_produtos(segmentos_ensino(nome)))),alcadas_aprovacao(*)"],
  ["territórios, regiões e verticais", "territorios_comerciais", "id,codigo,nome,regiao_comercial_id,vertical_negocio_id,regioes_comerciais(id,nome),verticais_negocio(id,vertical)"],
  ["perfis, papéis e estrutura comercial", "perfis_usuarios", "*,papeis_acesso(codigo,nome,nivel_hierarquia),manager:gerente_id(nome_completo),director:diretor_id(nome_completo),commercial_territory:territorios_comerciais!chave_estrangeira_perfis_usuarios_territorio_comercial_id(regioes_comerciais(nome),verticais_negocio(vertical))"],
  ["propostas e revisões", "propostas", "*,revisoes_simulacoes(simulacao_id)"],
];

const failures = [];
for (const [name, table, select] of queries) {
  const endpoint = new URL(`/rest/v1/${table}`, url);
  endpoint.searchParams.set("select", select);
  endpoint.searchParams.set("limit", "0");
  const response = await fetch(endpoint, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (response.ok) {
    console.log(`OK: ${name}`);
    continue;
  }
  const body = await response.json().catch(() => ({}));
  failures.push(`${name}: ${body.code ?? response.status} ${body.message ?? "Consulta recusada."}`);
}

if (failures.length) {
  throw new Error(`Relações Supabase inválidas:\n${failures.join("\n")}`);
}

for (const table of ["mantenedoras", "vinculos_organizacionais_escolas", "vinculos_escolas_contatos"]) {
  const endpoint = new URL(`/rest/v1/${table}`, url);
  endpoint.searchParams.set("select", "*");
  endpoint.searchParams.set("limit", "0");
  const response = await fetch(endpoint, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  const body = await response.json().catch(() => ({}));
  if (response.status !== 404 || body.code !== "PGRST205") {
    throw new Error(`A tabela removida ${table} ainda está publicada no PostgREST.`);
  }
  console.log(`OK: ${table} removida`);
}
