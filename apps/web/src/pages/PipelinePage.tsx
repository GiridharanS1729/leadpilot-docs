import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Kanban, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

interface Lead { id: string; businessName: string; category: string; city: string; score: number; pipelineStage: string; campaign: { name: string } }
interface LeadResult { items: Lead[]; pagination: { page: number; pages: number; total: number; pageSize: number } }
const groups = [{ name: "Discovery", stages: ["NEW", "QUALIFIED", "AUDIT_READY"] }, { name: "Outreach", stages: ["CONTACT_APPROVAL", "CONTACTED"] }, { name: "Engaged", stages: ["REPLIED", "INTERESTED", "DISCOVERY", "MEETING_SCHEDULED"] }, { name: "Proposal", stages: ["PROPOSAL_DRAFT", "PROPOSAL_SENT", "NEGOTIATION"] }, { name: "Closed", stages: ["WON", "LOST", "FOLLOW_UP_LATER", "DO_NOT_CONTACT", "ARCHIVED"] }];
const humanize = (value: string): string => value.toLowerCase().replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

export function PipelinePage(): ReactNode {
  const query = useQuery({ queryKey: ["pipeline"], queryFn: async () => { const first = await api<LeadResult>("/leads?page=1&pageSize=100&scope=all"); const remaining = await Promise.all(Array.from({ length: Math.max(0, first.pagination.pages - 1) }, (_, index) => api<LeadResult>(`/leads?page=${index + 2}&pageSize=100&scope=all`))); return { items: [...first.items, ...remaining.flatMap((page) => page.items)], total: first.pagination.total }; }, refetchInterval: 10_000 });
  return <div className="page"><div className="page-header"><div><h1>Pipeline</h1><p>Live lead movement from discovery through conversion.</p></div><span className="badge active">Auto-refreshing · {query.data?.total ?? 0} leads</span></div>{query.isLoading ? <div className="skeleton table-skeleton" /> : query.data?.items.length ? <div className="pipeline-board">{groups.map((group) => { const leads = query.data!.items.filter((lead) => group.stages.includes(lead.pipelineStage)); return <section className="pipeline-column" key={group.name}><div className="pipeline-column-heading"><h2>{group.name}</h2><span>{leads.length}</span></div><div className="pipeline-column-list">{leads.map((lead) => <Link className="pipeline-lead-card" to={`/leads/${lead.id}`} key={lead.id}><div><strong>{lead.businessName}</strong><span className="score-pill">{lead.score}</span></div><small>{lead.category}</small><small><MapPin />{lead.city}</small><footer><span>{humanize(lead.pipelineStage)}</span><ArrowRight /></footer></Link>)}{!leads.length && <div className="pipeline-empty"><Kanban /><span>No leads in this stage</span></div>}</div></section>; })}</div> : <div className="panel empty large"><Kanban /><strong>No pipeline leads yet</strong><span>Run a campaign to populate the live pipeline.</span><Link className="primary button-link" to="/campaigns">Open campaigns</Link></div>}</div>;
}
