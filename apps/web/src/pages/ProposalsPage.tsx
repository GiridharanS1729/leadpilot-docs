import { useQuery } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ProposalModal } from "../components/ProposalModal";
import { api } from "../lib/api";

interface Proposal { id: string; number: string; title: string; status: string; total: number; advanceAmount: number; expiresAt: string; updatedAt: string; lead: { id: string; businessName: string; city: string }; project: { id: string; name: string } | null }
const money = (value: number): string => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export function ProposalsPage(): ReactNode {
  const [openId, setOpenId] = useState<string | null>(null); const query = useQuery({ queryKey: ["proposals"], queryFn: () => api<Proposal[]>("/proposals"), refetchInterval: 10_000 });
  return <div className="page"><div className="page-header"><div><h1>Proposals</h1><p>Live proposal values, status, expiry, and downloadable documents.</p></div><span className="badge active">{query.data?.length ?? 0} proposals</span></div>{query.isLoading ? <div className="skeleton table-skeleton" /> : query.data?.length ? <div className="proposal-grid">{query.data.map((proposal) => <button className="panel proposal-list-card" onClick={() => setOpenId(proposal.id)} key={proposal.id}><div><span className="badge info">{proposal.number}</span><span className="badge active">{proposal.status.toLowerCase()}</span></div><h2>{proposal.lead.businessName}</h2><p>{proposal.title} · {proposal.lead.city}</p><strong>{money(proposal.total)}</strong><small>Advance {money(proposal.advanceAmount)} · Valid until {new Date(proposal.expiresAt).toLocaleDateString()}</small><span className="text-link">Open and edit proposal →</span></button>)}</div> : <div className="panel empty large"><FileText /><strong>No proposals yet</strong><span>Generate a proposal from a qualified lead.</span></div>}{openId && <ProposalModal proposalId={openId} onClose={() => setOpenId(null)} />}</div>;
}
