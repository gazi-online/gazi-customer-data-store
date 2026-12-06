"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Phone,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Send,
  ExternalLink,
  Users,
  Search,
  RefreshCw,
} from "lucide-react";
import {
  ContactQueueItem,
  COMMUNICATION_TEMPLATES,
  renderTemplate,
  generateWhatsAppLink,
  CommunicationChannel,
  CommunicationDirection,
  CommunicationOutcome,
} from "@/lib/communications/communicationEngine";
import {
  recordCommunication,
  getContactQueue,
  getShopBusinessName,
} from "@/app/(dashboard)/communications/actions";
import { sendWhatsAppMessageAction } from "@/app/(dashboard)/communications/whatsapp-actions";
import { notify as toast } from "@/lib/toast";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys, DASHBOARD_MEMORY_SCOPE } from "@/lib/queryKeys";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";

interface CommunicationCenterViewProps {
  initialQueue?: ContactQueueItem[];
  shopName?: string;
}

export function CommunicationCenterView({
  initialQueue,
  shopName,
}: CommunicationCenterViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    data: queue = initialQueue || [],
    isLoading: isQueueLoading,
    isError: isQueueError,
    refetch: refetchQueue,
    isFetching: isQueueFetching,
  } = useQuery({
    queryKey: queryKeys.communications.queue(DASHBOARD_MEMORY_SCOPE),
    queryFn: () => getContactQueue(),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });

  const { data: currentShopName = shopName || "Shop" } = useQuery({
    queryKey: queryKeys.communications.shopName(DASHBOARD_MEMORY_SCOPE),
    queryFn: () => getShopBusinessName(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  const [filterType, setFilterType] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeModalItem, setActiveModalItem] = useState<ContactQueueItem | null>(null);
  const [modalMode, setModalMode] = useState<"whatsapp" | "log">("whatsapp");

  // WhatsApp template draft state
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>("followup_reminder");
  const [customMessage, setCustomMessage] = useState<string>("");

  // Log communication modal state
  const [logChannel, setLogChannel] = useState<CommunicationChannel>("phone");
  const [logDirection, setLogDirection] = useState<CommunicationDirection>("outbound");
  const [logOutcome, setLogOutcome] = useState<CommunicationOutcome>("contacted");
  const [logNotes, setLogNotes] = useState<string>("");
  const [isPending, startTransition] = useTransition();

  // Open WhatsApp Modal
  const handleOpenWhatsApp = (item: ContactQueueItem) => {
    setActiveModalItem(item);
    setModalMode("whatsapp");
    const tmplKey = item.recommendedTemplate || "followup_reminder";
    setSelectedTemplateKey(tmplKey);
    const msg = renderTemplate(tmplKey, {
      customer_name: item.customerName,
      service_name: item.serviceName || undefined,
      request_number: item.requestNumber || undefined,
      follow_up_date: item.dueDate ? new Date(item.dueDate).toLocaleDateString("en-IN") : "Today",
      document_name: item.documentName || undefined,
      expiry_date: item.dueDate ? new Date(item.dueDate).toLocaleDateString("en-IN") : undefined,
      amount_due: item.amountDue || "0",
      shop_name: currentShopName,
    });
    setCustomMessage(msg);
  };

  // Open Log Modal
  const handleOpenLog = (item: ContactQueueItem) => {
    setActiveModalItem(item);
    setModalMode("log");
    setLogChannel("phone");
    setLogDirection("outbound");
    setLogOutcome("contacted");
    setLogNotes("");
  };

  const handleTemplateChange = (newKey: string) => {
    setSelectedTemplateKey(newKey);
    if (!activeModalItem) return;
    const msg = renderTemplate(newKey, {
      customer_name: activeModalItem.customerName,
      service_name: activeModalItem.serviceName || undefined,
      request_number: activeModalItem.requestNumber || undefined,
      follow_up_date: activeModalItem.dueDate
        ? new Date(activeModalItem.dueDate).toLocaleDateString("en-IN")
        : "Today",
      document_name: activeModalItem.documentName || undefined,
      expiry_date: activeModalItem.dueDate
        ? new Date(activeModalItem.dueDate).toLocaleDateString("en-IN")
        : undefined,
      amount_due: activeModalItem.amountDue || "0",
      shop_name: currentShopName,
    });
    setCustomMessage(msg);
  };

  const handleSendDirectWhatsApp = () => {
    if (!activeModalItem || !activeModalItem.customerPhone) {
      toast.error("Customer does not have a registered mobile number");
      return;
    }

    startTransition(async () => {
      try {
        await sendWhatsAppMessageAction({
          customerId: activeModalItem.customerId,
          customerServiceId: activeModalItem.requestId,
          phone: activeModalItem.customerPhone,
          message: customMessage,
          templateKey: selectedTemplateKey,
        });
        await queryClient.invalidateQueries({
          queryKey: queryKeys.communications.queue(DASHBOARD_MEMORY_SCOPE),
        });
        toast.success("WhatsApp message sent directly and logged!");
        setActiveModalItem(null);
        router.refresh();
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to send WhatsApp message");
      }
    });
  };

  const handleLaunchWhatsApp = () => {
    if (!activeModalItem || !activeModalItem.customerPhone) {
      toast.error("Customer does not have a registered mobile number");
      return;
    }
    const link = generateWhatsAppLink(activeModalItem.customerPhone, customMessage);
    if (!link) {
      toast.error("Invalid phone format for WhatsApp. Must be a valid Indian mobile.");
      return;
    }

    window.open(link, "_blank", "noopener,noreferrer");

    // Auto-record outbound WhatsApp communication
    startTransition(async () => {
      try {
        await recordCommunication({
          customerId: activeModalItem.customerId,
          customerServiceId: activeModalItem.requestId,
          channel: "whatsapp",
          direction: "outbound",
          templateKey: selectedTemplateKey,
          messageSnapshot: customMessage,
          outcome: "contacted",
          notes: "Launched via Communication Center WhatsApp link",
        });
        await queryClient.invalidateQueries({
          queryKey: queryKeys.communications.queue(DASHBOARD_MEMORY_SCOPE),
        });
        toast.success("WhatsApp opened and contact logged to history!");
        setActiveModalItem(null);
        router.refresh();
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to log communication");
      }
    });
  };

  const handleSubmitLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalItem) return;

    startTransition(async () => {
      try {
        await recordCommunication({
          customerId: activeModalItem.customerId,
          customerServiceId: activeModalItem.requestId,
          channel: logChannel,
          direction: logDirection,
          outcome: logOutcome,
          notes: logNotes.trim() || null,
        });
        await queryClient.invalidateQueries({
          queryKey: queryKeys.communications.queue(DASHBOARD_MEMORY_SCOPE),
        });
        toast.success("Communication recorded successfully!");
        setActiveModalItem(null);
        router.refresh();
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to record communication");
      }
    });
  };

  // Filter queue
  const filteredQueue = queue.filter((item) => {
    if (filterType !== "all") {
      if (filterType === "followups" && !item.type.startsWith("followup")) return false;
      if (filterType === "renewals" && !item.type.startsWith("doc_")) return false;
      if (filterType === "actions" && item.type !== "request_action") return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = item.customerName.toLowerCase().includes(q);
      const matchPhone = item.customerPhone?.includes(q);
      const matchRef = item.requestNumber?.toLowerCase().includes(q);
      const matchService = item.serviceName?.toLowerCase().includes(q);
      const matchDoc = item.documentName?.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchRef && !matchService && !matchDoc) return false;
    }
    return true;
  });

  const countOverdue = queue.filter((i) => i.type === "followup_overdue" || i.type === "doc_expired").length;
  const countToday = queue.filter((i) => i.type === "followup_today").length;
  const countActions = queue.filter((i) => i.type === "request_action").length;

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <PageHeader
        title="Communication & Reminder Center"
        description="Actionable daily outreach queue for follow-ups, document renewals, and service collections."
        icon={MessageSquare}
        iconVariant="badge"
        actions={
          <button
            type="button"
            onClick={() => refetchQueue()}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold rounded-xl shadow-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isQueueFetching ? "animate-spin" : ""}`} />
            Refresh Queue
          </button>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-zinc-500">Total In Queue</span>
            <Users className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-zinc-100 mt-2 tabular-nums">{queue.length}</div>
          <div className="text-xs text-slate-500 dark:text-zinc-400 mt-1">Pending contacts</div>
        </div>

        <div className="bg-rose-50/20 dark:bg-rose-950/20 p-4 rounded-2xl border border-rose-100 dark:border-rose-900/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-500 dark:text-rose-400">Overdue / Expired</span>
            <AlertCircle className="h-4 w-4 text-rose-500 dark:text-rose-400" />
          </div>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-2 tabular-nums">{countOverdue}</div>
          <div className="text-xs text-rose-500 dark:text-rose-400/90 mt-1">Immediate action needed</div>
        </div>

        <div className="bg-amber-50/20 dark:bg-amber-950/20 p-4 rounded-2xl border border-amber-100 dark:border-amber-900/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Due Today</span>
            <Clock className="h-4 w-4 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-2 tabular-nums">{countToday}</div>
          <div className="text-xs text-amber-600 dark:text-amber-400/90 mt-1">Follow-ups scheduled today</div>
        </div>

        <div className="bg-blue-50/20 dark:bg-blue-950/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/40 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Action Required</span>
            <CheckCircle2 className="h-4 w-4 text-blue-500 dark:text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-2 tabular-nums">{countActions}</div>
          <div className="text-xs text-blue-500 dark:text-blue-400/90 mt-1">Customer input awaited</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {(
            [
              ["all", `All Queue (${queue.length})`],
              ["followups", "Follow-ups"],
              ["renewals", "Doc Renewals"],
              ["actions", "Action Required"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterType(key)}
              className={`px-3 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                filterType === key
                  ? "bg-violet-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" aria-hidden="true" />
          <input
            type="text"
            aria-label="Search communication queue"
            placeholder="Search by name, phone, ref..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-[44px] pl-9 pr-3 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
          />
        </div>
      </div>

      {/* Queue Table / Mobile Cards */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        {isQueueLoading ? (
          <div className="p-8 space-y-4 animate-pulse">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={`comm-skel-${idx}`} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-zinc-800 last:border-0">
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 w-32 bg-slate-200 dark:bg-zinc-800 rounded" />
                  <div className="h-3 w-48 bg-slate-100 dark:bg-zinc-800/70 rounded" />
                </div>
                <div className="h-7 w-20 bg-slate-100 dark:bg-zinc-800 rounded-xl" />
              </div>
            ))}
          </div>
        ) : isQueueError ? (
          <div className="p-12 text-center">
            <AlertCircle className="h-10 w-10 text-rose-500 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">Unable to load communication queue</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
              Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => refetchQueue()}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs font-semibold rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredQueue.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">Communication Queue Clear!</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
              There are no pending reminders, overdue follow-ups, or expiring documents requiring customer contact.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Priority / Type</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Reason / Target</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4 text-right">Outreach Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-slate-700 dark:text-zinc-300">
                  {filteredQueue.map((item) => {
                    const isUrgent = item.priority === "urgent";
                    const isHigh = item.priority === "high";

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/40 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                isUrgent
                                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                  : isHigh
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                              }`}
                            >
                              {item.priority}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 capitalize">
                              {item.type.replace("_", " ")}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <Link
                            href={`/customers/${item.customerId}`}
                            className="font-semibold text-slate-900 dark:text-zinc-100 hover:text-violet-600 dark:hover:text-violet-400 transition-colors block"
                          >
                            {item.customerName}
                          </Link>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5 tabular-nums">
                            <Phone className="h-3 w-3 text-slate-400 dark:text-zinc-500" />
                            <span>{item.customerPhone || "No Phone Registered"}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-800 dark:text-zinc-200">{item.reason}</div>
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 flex items-center gap-2 flex-wrap">
                            {item.requestId && (
                              <Link
                                href={`/requests/${item.requestId}`}
                                className="text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-0.5"
                              >
                                Req #{item.requestNumber || item.requestId.slice(0, 8)}
                                <ExternalLink className="h-2.5 w-2.5" />
                              </Link>
                            )}
                            {item.serviceName && <span>• {item.serviceName}</span>}
                            {item.documentName && <span>• {item.documentName}</span>}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                          {item.dueDate ? (
                            <div className="flex items-center gap-1.5 text-slate-700 dark:text-zinc-300">
                              <Calendar className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                              <span>{new Date(item.dueDate).toLocaleDateString("en-IN")}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 dark:text-zinc-500">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenWhatsApp(item)}
                              disabled={!item.customerPhone}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-xl transition-colors shadow-xs ${
                                item.customerPhone
                                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                  : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed"
                              }`}
                              title={item.customerPhone ? "Send WhatsApp Message" : "No Phone"}
                            >
                              <Send className="h-3 w-3" />
                              WhatsApp
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenLog(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold rounded-xl shadow-xs transition-colors"
                            >
                              Log Contact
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
            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
              {filteredQueue.map((item) => {
                const isUrgent = item.priority === "urgent";
                const isHigh = item.priority === "high";

                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/customers/${item.customerId}`}
                          className="font-semibold text-sm text-slate-900 dark:text-zinc-100 hover:text-violet-600 dark:hover:text-violet-400 block truncate"
                        >
                          {item.customerName}
                        </Link>
                        <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <Phone className="h-3 w-3 text-slate-400 dark:text-zinc-500" />
                          <span>{item.customerPhone || "No Phone Registered"}</span>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                          isUrgent
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            : isHigh
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {item.priority}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700 dark:text-zinc-300 space-y-1">
                      <div className="font-medium text-slate-800 dark:text-zinc-200">{item.reason}</div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-center gap-2 flex-wrap">
                        <span className="capitalize">{item.type.replace("_", " ")}</span>
                        {item.dueDate && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            • <Calendar className="h-3 w-3" /> {new Date(item.dueDate).toLocaleDateString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenWhatsApp(item)}
                        disabled={!item.customerPhone}
                        className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-colors shadow-xs ${
                          item.customerPhone
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed"
                        }`}
                      >
                        <Send className="h-3.5 w-3.5" />
                        WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenLog(item)}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 text-xs font-semibold rounded-xl shadow-xs transition-colors"
                      >
                        Log Contact
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* WHATSAPP TEMPLATE MODAL */}
      <Modal
        isOpen={Boolean(activeModalItem && modalMode === "whatsapp")}
        onClose={() => setActiveModalItem(null)}
        title="Send WhatsApp Outreach"
        description={
          activeModalItem
            ? `To: ${activeModalItem.customerName} (${activeModalItem.customerPhone})`
            : undefined
        }
        size="lg"
        closeOnBackdrop={false}
        headerIcon={
          <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
            WA
          </div>
        }
      >
        <div className="space-y-4">
          {/* Template Selector */}
          <div className="space-y-1.5">
            <label htmlFor="wa-template-select" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Select Template
            </label>
            <select
              id="wa-template-select"
              value={selectedTemplateKey}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="w-full min-h-[44px] text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-slate-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              {Object.values(COMMUNICATION_TEMPLATES).map((t) => (
                <option key={t.key} value={t.key}>
                  {t.name} ({t.category})
                </option>
              ))}
            </select>
          </div>

          {/* Message Preview */}
          <div className="space-y-1.5">
            <label htmlFor="wa-message-preview" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Message Preview (Editable)
            </label>
            <textarea
              id="wa-message-preview"
              rows={5}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-slate-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 leading-relaxed"
            />
            <p className="text-[11px] text-slate-400 dark:text-zinc-500">
              Variables have been safely resolved. You can freely edit this text before launching WhatsApp.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setActiveModalItem(null)}
              className="px-4 py-2 min-h-[44px] text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleLaunchWhatsApp}
              disabled={isPending}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-100 text-xs font-bold rounded-xl transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {isPending ? "Opening..." : "Open wa.me"}
            </button>
            <button
              type="button"
              onClick={handleSendDirectWhatsApp}
              disabled={isPending}
              className="inline-flex items-center gap-2 px-5 py-2 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              {isPending ? "Sending..." : "Send Directly (API)"}
            </button>
          </div>
        </div>
      </Modal>

      {/* LOG COMMUNICATION MODAL */}
      <Modal
        isOpen={Boolean(activeModalItem && modalMode === "log")}
        onClose={() => setActiveModalItem(null)}
        title="Record Communication"
        description={activeModalItem ? `Customer: ${activeModalItem.customerName}` : undefined}
        size="md"
        closeOnBackdrop={false}
      >
        <form onSubmit={handleSubmitLog} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="log-channel-select" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                Channel
              </label>
              <select
                id="log-channel-select"
                value={logChannel}
                onChange={(e) => setLogChannel(e.target.value as CommunicationChannel)}
                className="w-full min-h-[44px] text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-slate-800 dark:text-zinc-100"
              >
                <option value="phone">Phone Call</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="in_person">In-Person Visit</option>
                <option value="sms">SMS</option>
                <option value="email">Email</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="log-direction-select" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                Direction
              </label>
              <select
                id="log-direction-select"
                value={logDirection}
                onChange={(e) => setLogDirection(e.target.value as CommunicationDirection)}
                className="w-full min-h-[44px] text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-slate-800 dark:text-zinc-100"
              >
                <option value="outbound">Outbound (Shop → Customer)</option>
                <option value="inbound">Inbound (Customer → Shop)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="log-outcome-select" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Outcome
            </label>
            <select
              id="log-outcome-select"
              value={logOutcome}
              onChange={(e) => setLogOutcome(e.target.value as CommunicationOutcome)}
              className="w-full min-h-[44px] text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-slate-800 dark:text-zinc-100"
            >
              <option value="contacted">Customer Contacted / Spoke</option>
              <option value="will_visit">Customer Will Visit Shop</option>
              <option value="docs_awaited">Customer Promised Documents</option>
              <option value="no_answer">No Answer / Switched Off</option>
              <option value="resolved">Matter Resolved</option>
              <option value="note_added">Informational Note</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="log-notes-input" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Notes / Discussion Details
            </label>
            <textarea
              id="log-notes-input"
              rows={3}
              placeholder="What was discussed or agreed upon..."
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              className="w-full text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setActiveModalItem(null)}
              className="px-4 py-2 min-h-[44px] text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 min-h-[44px] bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
            >
              {isPending ? "Saving..." : "Save Communication"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
