import { Bell, BriefcaseBusiness, ClipboardList, FileText, Inbox, Kanban, LayoutDashboard, LogOut, Megaphone, Menu, MessageSquareText, Moon, Search, Settings, Sun, Users, Workflow } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../App";
import { api, setCsrfToken } from "../lib/api";

const navigation = [{ to: "/", label: "Dashboard", icon: LayoutDashboard }, { to: "/campaigns", label: "Campaigns", icon: Megaphone }, { to: "/leads", label: "Leads", icon: Users }, { to: "/pipeline", label: "Pipeline", icon: Kanban }, { to: "/inbox", label: "Inbox", icon: Inbox }, { to: "/ai-conversations", label: "AI Conversations", icon: MessageSquareText }, { to: "/proposals", label: "Proposals", icon: FileText }, { to: "/tasks", label: "Tasks", icon: ClipboardList }, { to: "/automations", label: "Automations", icon: Workflow }];

export function AppShell(): ReactNode {
  const { auth, refresh } = useAuth(); const navigate = useNavigate();
  const [open, setOpen] = useState(false); const [dark, setDark] = useState(() => localStorage.getItem("theme") === "dark");
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); localStorage.setItem("theme", dark ? "dark" : "light"); }, [dark]);
  const logout = async (): Promise<void> => { await api("/auth/logout", { method: "POST" }); setCsrfToken(null); await refresh(); navigate("/auth"); };
  return <div className="app-shell">
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="brand"><span className="brand-mark">LP</span><span>LeadPilot Local</span></div>
      <nav aria-label="Primary navigation">{navigation.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)}><Icon />{label}</NavLink>)}</nav>
      <div className="sidebar-bottom"><NavLink to="/settings"><Settings />Settings</NavLink><p className="local-note"><span className="status-dot" />Supabase connected</p></div>
    </aside>
    {open && <button className="scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <div className="app-content">
      <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu /></button><div className="global-search"><Search /><input aria-label="Global search" placeholder="Search leads and campaigns" /></div><button className="icon-button" onClick={() => setDark(!dark)} aria-label="Toggle theme">{dark ? <Sun /> : <Moon />}</button><button className="icon-button" aria-label="Notifications"><Bell /></button><div className="user-chip"><BriefcaseBusiness /><span><strong>{auth?.user.name}</strong><small>{auth?.user.email}</small></span></div><button className="icon-button" onClick={() => void logout()} aria-label="Log out"><LogOut /></button></header>
      <main><Outlet /></main>
    </div>
  </div>;
}
