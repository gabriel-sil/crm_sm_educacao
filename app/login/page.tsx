"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "../../lib/supabase-client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const client = getSupabaseBrowserClient();
    if (!client) {
      router.replace("/oportunidades");
      return;
    }
    setSubmitting(true);
    setError("");
    const result = await client.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (result.error) {
      setError("E-mail ou senha inválidos.");
      return;
    }
    window.location.assign("/oportunidades");
  };

  return <main className="login-page"><section className="login-card" aria-labelledby="login-title"><div className="login-brand"><span><Sparkles size={19} /></span><b>CRM Comercial</b></div><header><span className="login-kicker">Acesso à plataforma</span><h1 id="login-title">Boas-vindas de volta</h1><p>Entre para acompanhar sua operação comercial.</p></header><form onSubmit={submit}><label>E-mail<input type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="nome@crm.edu.br" autoComplete="email" required autoFocus /></label><label>Senha<span className="login-password"><LockKeyhole size={16} aria-hidden="true" /><input type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="Digite sua senha" autoComplete="current-password" required /></span></label>{error && <p role="alert">{error}</p>}<button className="login-submit" type="submit" disabled={submitting}>{submitting ? "Entrando..." : "Entrar"} <ArrowRight size={16} /></button></form>{!isSupabaseConfigured() && <p className="login-note">Ambiente de demonstração: use quaisquer dados para entrar.</p>}</section></main>;
}
