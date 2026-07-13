import { useQuery } from "@tanstack/react-query";
import { Inbox, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

interface Conversation { id: string; leadId: string; channel: string; status: string; unreadCount: number; summary: string | null; sentiment: string | null; intent: string | null; updatedAt: string; lead: { businessName: string }; messages: Array<{ id: string; direction: string; body: string; createdAt: string }> }
const humanize = (value: string): string => value.toLowerCase().replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());

export function InboxPage(): ReactNode {
  const query = useQuery({ queryKey: ["inbox"], queryFn: () => api<Conversation[]>("/conversations"), refetchInterval: 5_000 });
  return <div className="page"><div className="page-header"><div><h1>Inbox</h1><p>Live lead conversations and reply context across channels.</p></div><span className="badge active">{query.data?.reduce((total, item) => total + item.unreadCount, 0) ?? 0} unread</span></div>{query.isLoading ? <div className="skeleton table-skeleton" /> : query.data?.length ? <div className="inbox-list">{query.data.map((conversation) => { const latest = conversation.messages.at(-1); return <Link className="panel inbox-card" to={`/leads/${conversation.leadId}`} key={conversation.id}><div className="inbox-avatar"><MessageCircle /></div><div><div className="inbox-title"><strong>{conversation.lead.businessName}</strong><span>{new Date(conversation.updatedAt).toLocaleString()}</span></div><p>{latest?.body ?? conversation.summary ?? "No messages recorded."}</p><div className="tag-row"><span className="badge info">{humanize(conversation.channel)}</span>{conversation.intent && <span className="tag">{humanize(conversation.intent)}</span>}{conversation.sentiment && <span className="tag">{humanize(conversation.sentiment)}</span>}</div></div>{conversation.unreadCount > 0 && <span className="inbox-unread">{conversation.unreadCount}</span>}</Link>; })}</div> : <div className="panel empty large"><Inbox /><strong>No conversations yet</strong><span>Replies from contacted leads will appear here automatically.</span><Link className="primary button-link" to="/leads">Open leads</Link></div>}</div>;
}
