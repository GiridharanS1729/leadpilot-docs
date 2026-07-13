import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../App";
import { api, setCsrfToken } from "../lib/api";

export function AuthPage(): ReactNode {
  const { auth, refresh } = useAuth(); const navigate = useNavigate();
  const [registrationOpen, setRegistrationOpen] = useState(false); const [recoveryKey, setRecoveryKey] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { void api<{ registrationOpen: boolean }>("/auth/status").then((value) => setRegistrationOpen(value.registrationOpen)); }, []);
  useEffect(() => { if (auth) navigate("/"); }, [auth, navigate]);
  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault(); setBusy(true); const values = new FormData(event.currentTarget);
    try {
      const body = registrationOpen ? { name: values.get("name"), email: values.get("email"), password: values.get("password") } : { email: values.get("email"), password: values.get("password") };
      const result = await api<{ csrfToken: string; recoveryKey?: string }>(registrationOpen ? "/auth/register" : "/auth/login", { method: "POST", body: JSON.stringify(body) });
      setCsrfToken(result.csrfToken); if (result.recoveryKey) setRecoveryKey(result.recoveryKey); else { await refresh(); navigate("/"); }
    } catch (error) { toast.error(error instanceof Error ? error.message : "Authentication failed."); } finally { setBusy(false); }
  };
  if (recoveryKey) return <div className="auth-page"><section className="auth-card"><span className="eyebrow">One-time recovery key</span><h1>Store this key safely</h1><p>It is shown only once and is required for local password recovery.</p><code className="recovery-key">{recoveryKey}</code><button className="primary" onClick={() => void refresh()}>I saved the recovery key</button></section></div>;
  return <div className="auth-page"><section className="auth-intro"><span className="brand-mark large">LP</span><h1>LeadPilot Local</h1><p>Discover, qualify, contact, and convert local-business leads while keeping sensitive decisions under your control.</p><div className="trust-note">Your application data is stored in your Supabase project.</div></section><section className="auth-card"><span className="eyebrow">{registrationOpen ? "First-time setup" : "Welcome back"}</span><h2>{registrationOpen ? "Create workspace administrator" : "Log in"}</h2><form onSubmit={(event) => void submit(event)}>{registrationOpen && <label>Full name<input name="name" required minLength={2} autoComplete="name" /></label>}<label>Email<input name="email" type="email" required autoComplete="email" /></label><label>Password<input name="password" type="password" required minLength={registrationOpen ? 10 : 1} autoComplete={registrationOpen ? "new-password" : "current-password"} /></label><button className="primary" disabled={busy}>{busy ? "Please wait…" : registrationOpen ? "Create administrator" : "Log in"}</button></form></section></div>;
}
