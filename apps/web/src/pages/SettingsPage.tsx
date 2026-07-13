import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { api } from "../lib/api";

interface ApifySettings { actorId?: string; tokenConfigured: boolean }

export function SettingsPage(): ReactNode {
  const client = useQueryClient(); const [token, setToken] = useState("");
  const settings = useQuery({ queryKey: ["settings", "apify"], queryFn: () => api<ApifySettings>("/settings/apify") });
  const save = useMutation({ mutationFn: (body: { actorId: string; apiToken?: string }) => api<ApifySettings>("/settings/apify", { method: "PUT", body: JSON.stringify(body) }), onSuccess: async () => { setToken(""); toast.success("Apify settings saved"); await client.invalidateQueries({ queryKey: ["settings", "apify"] }); }, onError: (error) => toast.error(error.message) });
  const submit = (event: FormEvent<HTMLFormElement>): void => { event.preventDefault(); const form = new FormData(event.currentTarget); save.mutate({ actorId: String(form.get("actorId")).trim(), ...(token.trim() ? { apiToken: token.trim() } : {}) }); };
  return <div className="page"><div className="page-header"><div><h1>Settings</h1><p>Manage live lead-discovery credentials stored encrypted in the local database.</p></div></div><form className="panel form-grid" onSubmit={submit}><div className="full section-heading"><h2>Apify</h2><p>{settings.data?.tokenConfigured ? "An API token is configured. Enter a new token only to replace it." : "Add an API token before running live campaigns."}</p></div><label>Actor ID<input key={settings.data?.actorId} name="actorId" required defaultValue={settings.data?.actorId ?? "compass/crawler-google-places"} /></label><label>API token<input type="password" autoComplete="new-password" value={token} onChange={(event) => setToken(event.target.value)} placeholder={settings.data?.tokenConfigured ? "Configured — enter to replace" : "Enter Apify API token"} /></label><div className="form-actions full"><button className="primary" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save Apify settings"}</button></div></form></div>;
}
