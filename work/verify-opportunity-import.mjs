import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const config = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).flatMap(line => {
  const index = line.indexOf("=");
  return index > 0 && !line.startsWith("#") ? [[line.slice(0, index).trim(), line.slice(index + 1).trim()]] : [];
}));
const client = createClient(config.NEXT_PUBLIC_SUPABASE_URL, config.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
const auth = await client.auth.signInWithPassword({ email: "admin@crm.edu.br", password: "crm-demo-2026" });
if (auth.error) throw auth.error;
const result = await client.from("oportunidades").select("id", { count: "exact", head: true }).like("numero", "IMP-%");
if (result.error) throw result.error;
console.log(JSON.stringify({ oportunidades_importadas: result.count ?? 0 }));
