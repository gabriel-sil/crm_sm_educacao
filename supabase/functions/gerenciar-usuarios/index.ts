import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type ManagedUserPayload = {
  id?: string;
  nome_completo?: string;
  email_corporativo?: string;
  telefone?: string | null;
  url_avatar?: string | null;
  codigo_papel_acesso?: string;
  matricula_funcional?: string | null;
  cargo?: string | null;
  gerente_id?: string | null;
  diretor_id?: string | null;
  territorio_comercial_id?: string | null;
  situacao_comercial?: "active" | "inactive" | "leave";
};

type RequestBody =
  | { acao: "salvar_usuario"; usuario: ManagedUserPayload; senha?: string }
  | { acao: "redefinir_senha"; usuario_id: string; senha: string };

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const errorMessage = (error: unknown) => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Não foi possível concluir a operação";
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse(405, { erro: "Método não permitido" });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authorization = request.headers.get("Authorization");

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !authorization) {
    return jsonResponse(401, { erro: "Sessão autenticada necessária" });
  }

  const token = authorization.replace(/^Bearer\s+/i, "");
  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: callerData, error: callerError } = await authClient.auth.getUser(token);
    if (callerError || !callerData.user) return jsonResponse(401, { erro: "Sessão inválida ou expirada" });

    const { data: callerProfile, error: profileError } = await adminClient
      .from("perfis_usuarios")
      .select("id, ativo")
      .eq("id", callerData.user.id)
      .maybeSingle();

    if (profileError || !callerProfile?.ativo) {
      return jsonResponse(403, { erro: "Somente usuários ativos podem gerenciar acessos" });
    }

    const body = (await request.json()) as RequestBody;
    if (body.acao === "redefinir_senha") {
      if (!body.usuario_id) return jsonResponse(400, { erro: "Usuário não informado" });
      if (!body.senha || body.senha.length < 8) {
        return jsonResponse(400, { erro: "A senha deve ter no mínimo oito caracteres" });
      }
      const { error } = await adminClient.auth.admin.updateUserById(body.usuario_id, {
        password: body.senha,
      });
      if (error) throw error;
      return jsonResponse(200, { sucesso: true });
    }

    if (body.acao !== "salvar_usuario" || !body.usuario) {
      return jsonResponse(400, { erro: "Operação inválida" });
    }

    const usuario = body.usuario;
    const nome = usuario.nome_completo?.trim();
    const email = usuario.email_corporativo?.trim().toLowerCase();
    const situacao = usuario.situacao_comercial ?? "active";

    if (!nome) return jsonResponse(400, { erro: "Informe o nome completo" });
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return jsonResponse(400, { erro: "Informe um e-mail válido" });
    }
    if (!usuario.id && (!body.senha || body.senha.length < 8)) {
      return jsonResponse(400, { erro: "A senha inicial deve ter no mínimo oito caracteres" });
    }
    if (body.senha && body.senha.length < 8) {
      return jsonResponse(400, { erro: "A senha deve ter no mínimo oito caracteres" });
    }

    let usuarioId = usuario.id;
    let usuarioCriado = false;

    if (!usuarioId) {
      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password: body.senha,
        email_confirm: true,
        user_metadata: { full_name: nome },
      });
      if (error || !data.user) throw error ?? new Error("Não foi possível criar o login");
      usuarioId = data.user.id;
      usuarioCriado = true;
    } else {
      const attributes: Record<string, unknown> = {
        email,
        email_confirm: true,
        user_metadata: { full_name: nome },
        ban_duration: situacao === "inactive" ? "876000h" : "none",
      };
      if (body.senha) attributes.password = body.senha;
      const { error } = await adminClient.auth.admin.updateUserById(usuarioId, attributes);
      if (error) throw error;
    }

    const perfil = {
      ...usuario,
      id: usuarioId,
      nome_completo: nome,
      email_corporativo: email,
      situacao_comercial: situacao,
    };
    const { data: salvo, error: saveError } = await adminClient.rpc(
      "salvar_perfil_usuario_gestao_interno",
      { p_perfil: perfil, p_executor_id: callerData.user.id },
    );

    if (saveError) {
      if (usuarioCriado && usuarioId) await adminClient.auth.admin.deleteUser(usuarioId);
      throw saveError;
    }

    if (usuarioCriado && situacao === "inactive" && usuarioId) {
      const { error: banError } = await adminClient.auth.admin.updateUserById(usuarioId, {
        ban_duration: "876000h",
      });
      if (banError) throw banError;
    }

    return jsonResponse(200, { usuario: salvo });
  } catch (error) {
    return jsonResponse(400, { erro: errorMessage(error) });
  }
});
