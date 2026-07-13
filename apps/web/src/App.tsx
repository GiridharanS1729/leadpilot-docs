import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { api, setCsrfToken } from "./lib/api";
import { AppShell } from "./layouts/AppShell";
import { AuthPage } from "./pages/AuthPage";
import { AutomationsPage } from "./pages/AutomationsPage";
import { CampaignsPage } from "./pages/CampaignsPage";
import { ConversationAssistantPage } from "./pages/ConversationAssistantPage";
import { DashboardPage } from "./pages/DashboardPage";
import { InboxPage } from "./pages/InboxPage";
import { LeadDetailPage } from "./pages/LeadDetailPage";
import { LeadsPage } from "./pages/LeadsPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { PipelinePage } from "./pages/PipelinePage";
import { ProposalsPage } from "./pages/ProposalsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TasksPage } from "./pages/TasksPage";

interface AuthState { user: { id: string; name: string; email: string }; onboardingComplete: boolean }
interface AuthContextValue { auth: AuthState | null; refresh: () => Promise<void>; loading: boolean }
const authStorageKey = "leadpilot_logged_in";
const AuthContext = createContext<AuthContextValue | null>(null);
export const useAuth = (): AuthContextValue => useContext(AuthContext)!;

function AuthProvider({ children }: { children: ReactNode }): ReactNode {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = async (): Promise<void> => {
    try {
      const result = await api<AuthState & { csrfToken: string }>("/auth/me");
      setCsrfToken(result.csrfToken); setAuth(result); localStorage.setItem(authStorageKey, "true");
    } catch { setCsrfToken(null); setAuth(null); localStorage.removeItem(authStorageKey); }
    finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); }, []);
  return <AuthContext.Provider value={{ auth, refresh, loading }}>{children}</AuthContext.Provider>;
}

function ProtectedRoutes(): ReactNode {
  const { auth, loading } = useAuth();
  if (loading) return <div className="center-page"><div className="spinner" aria-label="Loading" /></div>;
  if (!auth) return <Navigate to="/auth" replace />;
  if (!auth.onboardingComplete) return <Routes><Route path="*" element={<OnboardingPage />} /></Routes>;
  return <Routes><Route element={<AppShell />}><Route index element={<DashboardPage />} /><Route path="campaigns" element={<CampaignsPage />} /><Route path="leads" element={<LeadsPage />} /><Route path="leads/:id" element={<LeadDetailPage />} /><Route path="pipeline" element={<PipelinePage />} /><Route path="inbox" element={<InboxPage />} /><Route path="ai-conversations" element={<ConversationAssistantPage />} /><Route path="proposals" element={<ProposalsPage />} /><Route path="tasks" element={<TasksPage />} /><Route path="automations" element={<AutomationsPage />} /><Route path="settings" element={<SettingsPage />} /><Route path="*" element={<Navigate to="/" replace />} /></Route></Routes>;
}

export function App(): ReactNode {
  return <AuthProvider><Routes><Route path="/auth" element={<AuthPage />} /><Route path="/*" element={<ProtectedRoutes />} /></Routes></AuthProvider>;
}
