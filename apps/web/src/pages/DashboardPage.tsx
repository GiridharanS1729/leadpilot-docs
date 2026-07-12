import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarClock, CircleAlert, IndianRupee, Target, Users } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../lib/api";

interface Dashboard { metrics: Record<string, number>; funnel: Array<{ name: string; value: number }>; priority: Array<{ id: string; businessName: string; category: string; city: string; score: number; pipelineStage: string }>; activity: Array<{ id: string; action: string; entity: string; createdAt: string }> }
const formatMoney = (value: number): string => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export function DashboardPage(): ReactNode {
  const query = useQuery({ queryKey: ["dashboard"], queryFn: () => api<Dashboard>("/dashboard") });
  if (query.isLoading) return <PageLoading />;
  if (query.error || !query.data) return <div className="error-panel"><CircleAlert /><div><h2>Dashboard unavailable</h2><p>{query.error instanceof Error ? query.error.message : "Refresh and try again."}</p></div><button onClick={() => void query.refetch()}>Retry</button></div>;
  const { metrics, funnel, priority, activity } = query.data;
  const cards = [
    ["Monthly target", metrics.monthlyClientTarget ?? 0, Target], ["Clients won", metrics.clientsWon ?? 0, Users],
    ["Leads discovered", metrics.leadsDiscovered ?? 0, Users], ["Qualified leads", metrics.qualifiedLeads ?? 0, Users],
    ["Leads contacted", metrics.leadsContacted ?? 0, Users], ["Replies received", metrics.repliesReceived ?? 0, Users],
    ["Interested leads", metrics.interestedLeads ?? 0, Users], ["Expected revenue", formatMoney(metrics.expectedRevenue ?? 0), IndianRupee],
    ["Follow-ups today", metrics.followUpsDueToday ?? 0, CalendarClock], ["Failed jobs", metrics.failedAutomationJobs ?? 0, CircleAlert]
  ] as const;
  return <div className="page"><div className="page-header"><div><h1>Dashboard</h1><p>Track this month’s acquisition pipeline from local database activity.</p></div><Link className="primary button-link" to="/campaigns">Create campaign</Link></div>
    <div className="metric-grid">{cards.map(([label, value, Icon]) => <article className="metric-card" key={label}><div><span>{label}</span><strong>{value}</strong></div><Icon /></article>)}</div>
    <div className="dashboard-grid"><section className="panel chart-panel"><div className="panel-heading"><div><h2>Acquisition funnel</h2><p>Current lead progression across all campaigns.</p></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={funnel}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="value" fill="var(--primary)" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
      <section className="panel"><div className="panel-heading"><div><h2>High-priority leads</h2><p>Highest rules-based scores.</p></div><Link to="/leads">View all</Link></div>{priority.length ? <div className="compact-list">{priority.map((lead) => <Link to={`/leads/${lead.id}`} key={lead.id}><span><strong>{lead.businessName}</strong><small>{lead.category} · {lead.city}</small></span><span className="score-pill">{lead.score}</span><ArrowRight /></Link>)}</div> : <Empty title="No leads yet" text="Run demo discovery from a campaign." />}</section>
      <section className="panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Security and workflow events.</p></div></div>{activity.length ? <div className="activity-list">{activity.map((item) => <div key={item.id}><span className="timeline-dot" /><span><strong>{item.action.toLowerCase().replaceAll("_", " ")}</strong><small>{item.entity} · {new Date(item.createdAt).toLocaleString()}</small></span></div>)}</div> : <Empty title="No activity yet" text="Actions taken in the workspace appear here." />}</section>
      <section className="panel progress-panel"><h2>Monthly progress</h2><div className="progress-ring" style={{ "--progress": `${Math.min(100, ((metrics.clientsWon ?? 0) / Math.max(1, metrics.monthlyClientTarget ?? 1)) * 100)}%` } as CSSProperties}><span><strong>{metrics.clientsWon ?? 0}</strong><small>of {metrics.monthlyClientTarget ?? 0} clients</small></span></div><p>{metrics.remainingTarget ?? 0} clients remain to reach the active campaign targets.</p></section></div>
  </div>;
}

function PageLoading(): ReactNode { return <div className="page"><div className="skeleton heading" /><div className="metric-grid">{Array.from({ length: 6 }, (_, index) => <div className="skeleton metric-card" key={index} />)}</div></div>; }
function Empty({ title, text }: { title: string; text: string }): ReactNode { return <div className="empty"><strong>{title}</strong><span>{text}</span></div>; }
