"use client";

import React, { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";
import { ConfirmDialog } from "@/components/app/ConfirmDialog";
import { StatLine } from "@/components/admin/AdminCommon";
import { useToast } from "@/components/app/Toast";
import { useAdminOverview, useAdminTerms } from "@/lib/mock/admin-api";
import { formatRelativeTime } from "@/lib/mock/time";
import {
  AlertTriangle,
  ArrowRight,
} from "lucide-react";

export default function AdminOverviewPage() {
  const { data, loading, refetch } = useAdminOverview();
  const { toggleSwapWindow } = useAdminTerms();
  const { toast } = useToast();

  const [windowConfirmOpen, setWindowConfirmOpen] = useState(false);

  const counts = data?.counts ?? {
    totalStudents: 0,
    activeStudents: 0,
    suspendedStudents: 0,
    unverified: 0,
    departments: 0,
    openRequests: 0,
    awaitingSwaps: 0,
    completedSwaps: 0,
  };
  const activeTerm = data?.activeTerm ?? null;
  const recentAudits = data?.recentAudits ?? [];

  const handleToggleSwapWindow = async () => {
    if (!activeTerm) return;
    await toggleSwapWindow(activeTerm.id, !activeTerm.swapWindowOpen);
    toast(`Swap window ${!activeTerm.swapWindowOpen ? "opened" : "closed"} for ${activeTerm.name}`);
    setWindowConfirmOpen(false);
    refetch();
  };

  return (
    <div className="space-y-8 text-left">
      <PageHeader
        title="Admin Portal Overview"
        description="Institutional health overview, advising window control, and priority items requiring attention."
        action={
          <button
            type="button"
            onClick={() => setWindowConfirmOpen(true)}
            disabled={!activeTerm}
            className={`px-4 py-2 rounded-[8px] text-xs font-semibold transition disabled:opacity-50 ${
              activeTerm?.swapWindowOpen
                ? "bg-[#D9381E] hover:bg-[#B32B14] text-white"
                : "bg-[#1D5B4A] hover:bg-[#164639] text-white"
            }`}
          >
            {activeTerm?.swapWindowOpen ? "Close swap window" : "Open swap window"}
          </button>
        }
      />

      {/* Needs Attention Block */}
      <div className="p-5 rounded-[12px] bg-white border border-[#16231F]/15 space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#D9381E]" />
          <h2 className="font-heading font-bold text-sm text-[#16231F]">
            Needs attention
          </h2>
        </div>

        <div className="divide-y divide-[#16231F]/10 text-xs">
          {counts.awaitingSwaps > 0 && (
            <div className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-semibold text-[#16231F]">
                  {counts.awaitingSwaps} swap proposals awaiting confirmation
                </span>
                <p className="text-[11px] text-[#16231F]/60">
                  Multiple students must lock in before the time window elapses.
                </p>
              </div>
              <Link
                href="/admin/swaps?status=AWAITING_CONFIRMATION"
                className="px-3 py-1 rounded-[6px] border border-[#16231F]/20 text-xs font-semibold hover:bg-[#16231F]/5"
              >
                View
              </Link>
            </div>
          )}

          {counts.unverified > 0 && (
            <div className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-semibold text-[#16231F]">
                  {counts.unverified} student accounts remain unverified
                </span>
                <p className="text-[11px] text-[#16231F]/60">
                  Students have not confirmed their university email inbox.
                </p>
              </div>
              <Link
                href="/admin/users"
                className="px-3 py-1 rounded-[6px] border border-[#16231F]/20 text-xs font-semibold hover:bg-[#16231F]/5"
              >
                View
              </Link>
            </div>
          )}

          {counts.suspendedStudents > 0 && (
            <div className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-semibold text-[#16231F]">
                  {counts.suspendedStudents} suspended accounts
                </span>
                <p className="text-[11px] text-[#16231F]/60">
                  Review suspensions and reactivate accounts where appropriate.
                </p>
              </div>
              <Link
                href="/admin/users?status=SUSPENDED"
                className="px-3 py-1 rounded-[6px] border border-[#16231F]/20 text-xs font-semibold hover:bg-[#16231F]/5"
              >
                View
              </Link>
            </div>
          )}

          {counts.awaitingSwaps === 0 && counts.unverified === 0 && counts.suspendedStudents === 0 && (
            <div className="py-2.5 text-[#16231F]/60">Nothing needs attention right now.</div>
          )}
        </div>
      </div>

      {/* Quick Figures (4-Stat Grid) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatLine
          label="Registered Students"
          value={loading ? "…" : counts.totalStudents}
          subtext={`${counts.activeStudents} active accounts`}
        />
        <StatLine
          label="Active Term"
          value={activeTerm?.name ?? "—"}
          subtext={activeTerm?.swapWindowOpen ? "Window is open" : "Window closed"}
        />
        <StatLine
          label="Open Requests"
          value={loading ? "…" : counts.openRequests}
          subtext="Awaiting a match"
        />
        <StatLine
          label="Completed Swaps"
          value={loading ? "…" : counts.completedSwaps}
          subtext={`${counts.awaitingSwaps} awaiting confirmation`}
        />
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Audit Activity */}
        <div className="lg:col-span-7 p-5 rounded-[12px] bg-white border border-[#16231F]/15 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#16231F]/10">
            <h2 className="font-heading font-bold text-sm text-[#16231F]">
              Recent Audit Activity
            </h2>
            <Link
              href="/admin/audit-logs"
              className="text-xs text-[#1D5B4A] hover:underline font-semibold"
            >
              View full audit log
            </Link>
          </div>

          <div className="divide-y divide-[#16231F]/10 text-xs">
            {recentAudits.length === 0 && (
              <div className="py-2.5 text-[#16231F]/60">No audit activity yet.</div>
            )}
            {recentAudits.map((item: any) => (
              <div key={item.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <span className="font-bold text-[#16231F]">
                    {item.action.replace(/_/g, " ")}
                  </span>
                  <p className="text-[11px] text-[#16231F]/70">{item.targetLabel}</p>
                </div>
                <span className="text-[10px] text-[#16231F]/50 font-mono whitespace-nowrap">
                  {formatRelativeTime(item.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Master Catalog Links */}
        <div className="lg:col-span-5 p-5 rounded-[12px] bg-white border border-[#16231F]/15 space-y-3">
          <h2 className="font-heading font-bold text-sm text-[#16231F]">
            Master Management Portals
          </h2>

          <div className="space-y-2 text-xs">
            {[
              { href: "/admin/users", title: "User Management", desc: "Search, verify, and moderate student and admin accounts." },
              { href: "/admin/courses", title: "Course & Section Catalog", desc: "Manage sections, faculties, and weekly slot schedules." },
              { href: "/admin/sections/import", title: "Batch CSV Import", desc: "Import registrar sections file with live validation." },
              { href: "/admin/analytics", title: "Cycle Analytics", desc: "Inspect swap resolution trends and bottleneck courses." },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="p-3 rounded-[8px] bg-[#F4F6F3] hover:bg-[#1D5B4A]/10 border border-[#16231F]/10 flex items-center justify-between transition block"
              >
                <div>
                  <p className="font-bold text-[#16231F]">{l.title}</p>
                  <p className="text-[11px] text-[#16231F]/60">{l.desc}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#16231F]/40" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={windowConfirmOpen}
        onClose={() => setWindowConfirmOpen(false)}
        onConfirm={handleToggleSwapWindow}
        title={
          activeTerm?.swapWindowOpen
            ? "Close advising swap window?"
            : "Open advising swap window?"
        }
        description={
          activeTerm?.swapWindowOpen
            ? "Students will no longer be able to post swap requests or confirm active cycle chains."
            : "Opening the window allows all students to submit requests and confirm matching cycles."
        }
        confirmLabel={activeTerm?.swapWindowOpen ? "Close window" : "Open window"}
        isDestructive={activeTerm?.swapWindowOpen}
      />
    </div>
  );
}
