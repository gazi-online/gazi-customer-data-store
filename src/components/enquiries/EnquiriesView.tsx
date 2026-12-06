"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  HelpCircle,
  Plus,
  Search,
  Phone,
  MessageSquare,
  CalendarClock,
  ArrowRightCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { notify as toast } from "@/lib/toast";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { EnquiryFormModal } from "./EnquiryFormModal";
import { EnquiryDetailModal } from "./EnquiryDetailModal";
import {
  getEnquiries,
  sendEnquiryFollowupWhatsApp,
} from "@/app/(dashboard)/enquiries/actions";
import type {
  EnquiryFormCustomerOption,
  EnquiryFormServiceOption,
  EnquiryRow,
  EnquiryStatus,
  EnquirySummaryStats,
} from "@/app/(dashboard)/enquiries/types";

interface EnquiriesViewProps {
  initialEnquiries: EnquiryRow[];
  initialStats: EnquirySummaryStats;
  customers: EnquiryFormCustomerOption[];
  services: EnquiryFormServiceOption[];
}

const STATUS_BADGE: Record<EnquiryStatus, { label: string; classes: string }> = {
  new: {
    label: "New",
    classes: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60",
  },
  in_progress: {
    label: "In Progress",
    classes: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60",
  },
  follow_up: {
    label: "Follow-up",
    classes: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
  },
  quoted: {
    label: "Quoted",
    classes: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/60",
  },
  converted: {
    label: "Converted",
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60",
  },
  closed: {
    label: "Closed",
    classes: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
  },
};

export function EnquiriesView({
  initialEnquiries,
  initialStats,
  customers,
  services,
}: EnquiriesViewProps) {
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<EnquiryRow[]>(initialEnquiries);
  const [stats, setStats] = useState<EnquirySummaryStats>(initialStats);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [followupsDueOnly, setFollowupsDueOnly] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [selectedEnquiry, setSelectedEnquiry] = useState<EnquiryRow | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(0);
  const [, startTransition] = useTransition();

  useEffect(() => {
    const timer = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(timer);
  }, [enquiries]);

  const refreshList = (opts?: {
    nextSearch?: string;
    nextStatus?: string;
    nextDueOnly?: boolean;
  }) => {
    const q = opts?.nextSearch !== undefined ? opts.nextSearch : search;
    const st = opts?.nextStatus !== undefined ? opts.nextStatus : statusFilter;
    const due =
      opts?.nextDueOnly !== undefined ? opts.nextDueOnly : followupsDueOnly;

    startTransition(async () => {
      const res = await getEnquiries({
        search: q,
        status: st,
        followupsDueOnly: due,
      });
      setEnquiries(res.enquiries);
      setStats(res.stats);
      router.refresh();
    });
  };

  const handleQuickWhatsApp = async (enq: EnquiryRow) => {
    setSendingId(enq.id);
    try {
      const res = await sendEnquiryFollowupWhatsApp(enq.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(`WhatsApp follow-up sent to ${enq.customer_name}!`);
      refreshList();
    } catch {
      toast.error("Failed to send WhatsApp follow-up.");
    } finally {
      setSendingId(null);
    }
  };

  const isFollowUpOverdue = (iso: string | null, status: EnquiryStatus) => {
    if (!iso || ["converted", "closed"].includes(status)) return false;
    return nowMs > 0 && new Date(iso).getTime() < nowMs;
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
      <PageHeader
        title="Enquiries & Follow-ups"
        description="Track customer queries, schedule follow-ups, and send WhatsApp updates."
        icon={HelpCircle}
        iconVariant="gradient"
        actions={
          <button
            type="button"
            onClick={() => setIsNewModalOpen(true)}
            className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] sm:min-h-0 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-colors"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            New Enquiry
          </button>
        }
      />

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Total Enquiries</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-zinc-100 mt-1 tabular-nums">
            {stats.total}
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs">
          <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">Open / Active</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-zinc-100 mt-1 tabular-nums">
            {stats.open}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = !followupsDueOnly;
            setFollowupsDueOnly(next);
            refreshList({ nextDueOnly: next });
          }}
          className={`text-left border rounded-2xl p-4 shadow-2xs transition-colors min-h-[44px] ${
            followupsDueOnly
              ? "bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700"
              : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 hover:bg-amber-50/40 dark:hover:bg-amber-950/20"
          }`}
        >
          <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            Follow-ups Due
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-zinc-100 mt-1 tabular-nums">
            {stats.followUpDue}
          </div>
        </button>
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs">
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Converted
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-zinc-100 mt-1 tabular-nums">
            {stats.converted}
          </div>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs">
        {/* Filter Toolbar */}
        <div className="p-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              refreshList();
            }}
            className="relative w-full md:max-w-sm"
          >
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
            <input
              type="text"
              value={search}
              aria-label="Search enquiries"
              onChange={(e) => {
                setSearch(e.target.value);
                refreshList({ nextSearch: e.target.value });
              }}
              placeholder="Search name, phone, subject, ENQ#..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["all", "All"],
                ["new", "New"],
                ["follow_up", "Follow-up"],
                ["in_progress", "In Progress"],
                ["quoted", "Quoted"],
                ["converted", "Converted"],
                ["closed", "Closed"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setStatusFilter(key);
                  refreshList({ nextStatus: key });
                }}
                className={`px-3.5 py-2 min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-semibold transition-colors ${
                  statusFilter === key
                    ? "bg-violet-600 text-white"
                    : "bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {enquiries.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={HelpCircle}
              title="No enquiries found"
              description="Add a new customer enquiry to track queries, follow-ups, and send WhatsApp updates."
              bordered={false}
              action={
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(true)}
                  className="inline-flex items-center px-4 py-2 min-h-[44px] text-xs font-semibold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 hover:bg-violet-100 dark:hover:bg-violet-900/50 rounded-xl transition-colors"
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  New Enquiry
                </button>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50/80 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 border-b border-slate-200 dark:border-zinc-800 text-xs font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Enquiry</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Subject / Note</th>
                    <th className="px-5 py-3.5">Follow-up</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {enquiries.map((enq) => {
                    const badge = STATUS_BADGE[enq.status] || STATUS_BADGE.new;
                    const overdue = isFollowUpOverdue(enq.follow_up_at, enq.status);
                    return (
                      <tr
                        key={enq.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <td className="px-5 py-4 align-top">
                          <div className="font-mono text-xs font-bold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                            {enq.enquiry_number}
                          </div>
                          <div className="text-[11px] text-slate-400 dark:text-zinc-500 capitalize mt-0.5">
                            {enq.source.replace("_", " ")}
                          </div>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <div className="font-semibold text-slate-900 dark:text-zinc-100">
                            {enq.customer_name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-zinc-400 font-mono flex items-center gap-1 mt-0.5">
                            <Phone className="h-3 w-3 text-slate-400 dark:text-zinc-500" />
                            {enq.phone}
                          </div>
                        </td>
                        <td className="px-5 py-4 align-top max-w-xs">
                          <div className="font-medium text-slate-900 dark:text-zinc-100 truncate">
                            {enq.subject}
                          </div>
                          {enq.last_update_note && (
                            <div className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                              {enq.last_update_note}
                            </div>
                          )}
                          {enq.quoted_amount !== null && (
                            <div className="text-xs font-mono font-semibold text-violet-700 dark:text-violet-400 mt-0.5">
                              Quoted: ₹{Number(enq.quoted_amount).toLocaleString("en-IN")}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4 align-top">
                          {enq.follow_up_at ? (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md whitespace-nowrap ${
                                overdue
                                  ? "bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60"
                                  : "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60"
                              }`}
                            >
                              <Clock className="h-3 w-3" />
                              {new Date(enq.follow_up_at).toLocaleString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 dark:text-zinc-500">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4 align-top">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 align-top text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleQuickWhatsApp(enq)}
                              disabled={sendingId === enq.id}
                              title="Send Follow-up on WhatsApp"
                              aria-label={`Send WhatsApp follow-up to ${enq.customer_name}`}
                              className="min-h-[44px] min-w-[44px] p-2 inline-flex items-center justify-center rounded-xl text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-transparent hover:border-emerald-200 dark:hover:border-emerald-800 transition-colors disabled:opacity-50"
                            >
                              <MessageSquare className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedEnquiry(enq)}
                              className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-semibold bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 border border-violet-200 dark:border-violet-800 transition-colors"
                            >
                              <span>Manage</span>
                              <ArrowRightCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800/80">
              {enquiries.map((enq) => {
                const badge = STATUS_BADGE[enq.status] || STATUS_BADGE.new;
                return (
                  <div key={enq.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-zinc-100">
                          {enq.customer_name}
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                          {enq.phone} · {enq.enquiry_number}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-slate-800 dark:text-zinc-200">
                      {enq.subject}
                    </div>
                    {enq.follow_up_at && (
                      <div className="text-xs text-amber-700 dark:text-amber-400 font-medium flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Follow-up:{" "}
                        {new Date(enq.follow_up_at).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleQuickWhatsApp(enq)}
                        disabled={sendingId === enq.id}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedEnquiry(enq)}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white"
                      >
                        Manage &amp; Update
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <EnquiryFormModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSuccess={() => {
          setIsNewModalOpen(false);
          refreshList();
        }}
        customers={customers}
        services={services}
      />

      <EnquiryDetailModal
        enquiry={selectedEnquiry}
        onClose={() => setSelectedEnquiry(null)}
        onUpdated={() => refreshList()}
      />
    </div>
  );
}
