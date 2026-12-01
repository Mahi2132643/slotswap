"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useAdminContactMessages } from "@/lib/mock/admin-api";
import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState, ErrorState } from "@/components/app/StateViews";
import { TableSkeleton } from "@/components/app/Skeleton";
import { useToast } from "@/components/app/Toast";
import { formatRelativeTime } from "@/lib/mock/time";
import { Mail, CheckCircle2, RotateCcw } from "lucide-react";

type ContactStatusFilter = "ALL" | "OPEN" | "RESOLVED";
type ContactMessage = {
  id: number | string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
};

function ContactInboxContent() {
  const { messages, loading, error, updateStatus, refetch } = useAdminContactMessages();
  const { toast } = useToast();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ContactStatusFilter>("ALL");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return (messages as ContactMessage[]).filter((m) => {
      if (status !== "ALL" && m.status !== status) return false;
      if (!query) return true;
      return [m.name, m.email, m.subject, m.message].some((v) =>
        String(v ?? "").toLowerCase().includes(query)
      );
    });
  }, [messages, q, status]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Contact Inbox" description="Loading messages..." />
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Contact Inbox" description="Messages from the public contact form." />
        <ErrorState message={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="Contact Inbox"
        description="Messages submitted from the public contact form."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, email, subject, message..."
          className="flex-1 p-2.5 rounded-[8px] border border-[#16231F]/20 text-xs bg-white"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ContactStatusFilter)}
          className="p-2.5 rounded-[8px] border border-[#16231F]/20 text-xs bg-white"
        >
          <option value="ALL">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="RESOLVED">Resolved</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No contact messages"
          description="Messages submitted through /contact will appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <article
              key={m.id}
              className="p-4 rounded-[12px] bg-white border border-[#16231F]/15 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-heading font-bold text-sm text-[#16231F]">{m.subject}</p>
                    <span
                      className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold ${
                        m.status === "RESOLVED"
                          ? "bg-[#C2E4CE] text-[#1D5B4A]"
                          : "bg-[#F5E39B] text-[#16231F]"
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#16231F]/70 mt-1">
                    <span className="font-semibold text-[#16231F]">{m.name}</span> · {m.email} ·{" "}
                    {formatRelativeTime(m.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#16231F]/20 text-xs font-semibold hover:bg-[#16231F]/5"
                  >
                    <Mail className="w-3.5 h-3.5" /> Reply
                  </a>
                  {m.status === "OPEN" ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateStatus(m.id, "RESOLVED");
                        toast("Marked as resolved");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#1D5B4A] text-white text-xs font-semibold hover:bg-[#164639]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateStatus(m.id, "OPEN");
                        toast("Reopened message");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#16231F]/20 text-xs font-semibold hover:bg-[#16231F]/5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reopen
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#16231F]/80 whitespace-pre-wrap leading-relaxed bg-[#F4F6F3] border border-[#16231F]/10 rounded-[8px] p-3">
                {m.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminContactPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-[#16231F]/60">Loading...</div>}>
      <ContactInboxContent />
    </Suspense>
  );
}
