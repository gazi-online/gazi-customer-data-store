"use client";

import React, { useEffect, useState, useTransition } from "react";
import {
  ScanLine,
  Upload,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Bot,
  Search,
  MessageSquare,
  Clock,
  RefreshCw,
} from "lucide-react";
import { notify as toast } from "@/lib/toast";
import { PageHeader } from "@/components/ui/PageHeader";
import { Modal } from "@/components/ui/Modal";
import {
  analyzeReceiptUploadAction,
  getReceiptTransactionsAction,
  sendWithdrawalReceiptWhatsAppAction,
  type ReceiptHistorySummary,
  type ReceiptTransactionRow,
} from "@/app/(dashboard)/receipts/actions";
import type { ExtractedWithdrawalReceipt } from "@/lib/receipts/receiptAnalyzer";

interface ReceiptsClientViewProps {
  initialTransactions: ReceiptTransactionRow[];
  initialSummary: ReceiptHistorySummary;
}

export function ReceiptsClientView({
  initialTransactions,
  initialSummary,
}: ReceiptsClientViewProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [autoSendOnAnalyze, setAutoSendOnAnalyze] = useState(false);
  const [receipt, setReceipt] = useState<ExtractedWithdrawalReceipt | null>(null);
  const [currentTransactionId, setCurrentTransactionId] = useState<string | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [messageText, setMessageText] = useState("");
  const [isAnalyzing, startAnalyze] = useTransition();
  const [isSending, startSend] = useTransition();

  const [transactions, setTransactions] = useState<ReceiptTransactionRow[]>(initialTransactions);
  const [summary, setSummary] = useState<ReceiptHistorySummary>(initialSummary);
  const [historySearch, setHistorySearch] = useState("");
  const [whatsappFilter, setWhatsappFilter] = useState<"all" | "sent" | "failed" | "pending">("all");
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [selectedTx, setSelectedTx] = useState<ReceiptTransactionRow | null>(null);
  const [resendPhone, setResendPhone] = useState("");
  const [resendMsg, setResendMsg] = useState("");
  const [isResending, setIsResending] = useState(false);

  const loadHistory = async (opts?: {
    search?: string;
    filter?: "all" | "sent" | "failed" | "pending";
  }) => {
    setIsLoadingHistory(true);
    try {
      const res = await getReceiptTransactionsAction({
        search: opts?.search !== undefined ? opts.search : historySearch,
        whatsappFilter: opts?.filter !== undefined ? opts.filter : whatsappFilter,
      });
      setTransactions(res.transactions);
      setSummary(res.summary);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const openTxModal = (tx: ReceiptTransactionRow) => {
    setSelectedTx(tx);
    setResendPhone(tx.whatsapp_phone || tx.extracted_phone || "");
    setResendMsg(tx.whatsapp_message || "");
  };

  useEffect(() => {
    if (!selectedTx) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isResending) setSelectedTx(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedTx, isResending]);

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select a receipt image or PDF first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    startAnalyze(async () => {
      const res = await analyzeReceiptUploadAction(formData);
      if (res.error || !res.receipt) {
        toast.error(res.error || "Failed to analyze receipt.");
        return;
      }

      setReceipt(res.receipt);
      setCurrentTransactionId(res.transactionId || null);
      const foundPhone = res.receipt.extractedPhone || "";
      setPhoneInput(foundPhone);
      setMessageText(res.previewMessage || "");
      toast.success(
        foundPhone
          ? `Receipt analyzed! Extracted mobile: ${foundPhone}`
          : "Receipt analyzed! Please enter customer mobile number."
      );

      if (autoSendOnAnalyze && foundPhone && res.previewMessage) {
        const sendRes = await sendWithdrawalReceiptWhatsAppAction({
          phone: foundPhone,
          message: res.previewMessage,
          rrnNumber: res.receipt.rrnNumber,
          transactionId: res.transactionId || null,
        });
        if (sendRes.error) {
          toast.error(`Auto-send failed: ${sendRes.error}`);
        } else {
          toast.success(`WhatsApp receipt auto-sent to ${foundPhone}!`);
        }
      }

      await loadHistory();
    });
  };

  const handleSendWhatsApp = () => {
    if (!phoneInput.trim()) {
      toast.error("Please enter the customer's 10-digit mobile number.");
      return;
    }
    startSend(async () => {
      const res = await sendWithdrawalReceiptWhatsAppAction({
        phone: phoneInput,
        message: messageText,
        rrnNumber: receipt?.rrnNumber,
        transactionId: currentTransactionId,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`WhatsApp receipt sent to ${phoneInput}!`);
      }
      await loadHistory();
    });
  };

  const handleResendFromModal = async () => {
    if (!selectedTx) return;
    if (!resendPhone.trim() || !resendMsg.trim()) {
      toast.error("Phone number and message are required.");
      return;
    }
    setIsResending(true);
    try {
      const res = await sendWithdrawalReceiptWhatsAppAction({
        phone: resendPhone,
        message: resendMsg,
        rrnNumber: selectedTx.rrn_number,
        transactionId: selectedTx.id,
      });
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(`WhatsApp SMS sent to ${resendPhone}!`);
        setSelectedTx(null);
      }
      await loadHistory();
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AEPS / UPI Receipt Analyzer"
        description="Upload an AEPS or UPI Cash Withdrawal receipt to extract Customer Name, RRN, Amount, and Mobile from UPI ID, send on WhatsApp, and store full transaction & SMS history."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload & Analyze Card */}
        <form
          onSubmit={handleAnalyze}
          className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-zinc-800 pb-3">
            <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center">
              <ScanLine className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Upload Withdrawal Receipt</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Supports JPG, PNG, WEBP, or PDF (max 10 MB)</p>
            </div>
          </div>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-zinc-700 hover:border-violet-400 rounded-2xl p-6 cursor-pointer bg-slate-50/50 dark:bg-zinc-950/50 transition-colors text-center">
            <Upload className="h-7 w-7 text-slate-400 dark:text-zinc-500 mb-2" />
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
              {selectedFile ? selectedFile.name : "Click to choose receipt image or PDF"}
            </span>
            <span className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
              PayNearby, Spice Money, Fino, Airtel, PhonePe, GPay, Paytm, etc.
            </span>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-300 cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={autoSendOnAnalyze}
              onChange={(e) => setAutoSendOnAnalyze(e.target.checked)}
              className="rounded border-slate-300 dark:border-zinc-700 dark:bg-zinc-900 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
            />
            <span>Auto-send WhatsApp immediately if mobile number is extracted</span>
          </label>

          <button
            type="submit"
            disabled={isAnalyzing || !selectedFile}
            className="w-full min-h-[44px] h-11 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Analyzing Receipt...</span>
              </>
            ) : (
              <>
                <ScanLine className="h-4 w-4" />
                <span>Analyze Receipt</span>
              </>
            )}
          </button>
        </form>

        {/* Extracted Details & WhatsApp Send Card */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Extracted Details &amp; WhatsApp</h2>
            {receipt && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="h-3 w-3" />
                {receipt.provider === "gemini" ? "AI Vision" : "OCR.space"}
              </span>
            )}
          </div>

          {!receipt ? (
            <div className="py-12 text-center text-xs text-slate-400 dark:text-zinc-500">
              Upload and analyze a receipt on the left to preview extracted details and send on WhatsApp.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5 text-xs bg-slate-50 dark:bg-zinc-950 p-3 rounded-xl border border-slate-200/70 dark:border-zinc-800">
                <div>
                  <span className="text-slate-400 dark:text-zinc-500 block text-[10px] uppercase font-bold">Status</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-100 capitalize">{receipt.status}</span>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-zinc-500 block text-[10px] uppercase font-bold">Amount</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-100 tabular-nums">
                    {receipt.amount ? `₹${receipt.amount}` : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-zinc-500 block text-[10px] uppercase font-bold">Name</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-100">{receipt.customerName || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-zinc-500 block text-[10px] uppercase font-bold">RRN / UTR</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-100 font-mono">{receipt.rrnNumber || "—"}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 dark:text-zinc-500 block text-[10px] uppercase font-bold">UPI ID</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-100">{receipt.upiId || "—"}</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-zinc-300 flex items-center justify-between">
                  <span>Customer WhatsApp Number</span>
                  {!receipt.extractedPhone && (
                    <span className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-normal">
                      <AlertCircle className="h-3 w-3" /> Not in UPI ID — enter manually
                    </span>
                  )}
                </label>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="10-digit mobile e.g. 9876543210"
                  className="w-full min-h-[44px] text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2.5 text-slate-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">WhatsApp Message (Editable)</label>
                <textarea
                  rows={7}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="w-full text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-slate-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <button
                type="button"
                onClick={handleSendWhatsApp}
                disabled={isSending || !phoneInput.trim()}
                className="w-full min-h-[44px] h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {isSending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending WhatsApp...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send WhatsApp Receipt</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Transaction History & WhatsApp SMS Logs */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200/80 dark:border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50/40 dark:bg-zinc-900/60">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
              Transaction History &amp; WhatsApp SMS Log
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              All analyzed Portal &amp; Telegram receipts with WhatsApp delivery status and SMS text.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
            <div className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400 block">Transactions</span>
              <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 tabular-nums">{summary.totalCount}</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
              <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400 block">Total Amount</span>
              <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                ₹{summary.totalAmount.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60">
              <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">WA Sent</span>
              <span className="text-sm font-bold text-emerald-800 dark:text-emerald-200 tabular-nums">{summary.whatsappSentCount}</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60">
              <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400 block">Failed</span>
              <span className="text-sm font-bold text-rose-800 dark:text-rose-200 tabular-nums">{summary.whatsappFailedCount}</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">Not Sent</span>
              <span className="text-sm font-bold text-amber-900 dark:text-amber-200 tabular-nums">{summary.whatsappPendingCount}</span>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              value={historySearch}
              aria-label="Search receipt transactions"
              onChange={(e) => {
                setHistorySearch(e.target.value);
                void loadHistory({ search: e.target.value });
              }}
              placeholder="Search name, RRN, UPI ID, mobile..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["all", "All"],
                ["sent", "WhatsApp Sent"],
                ["failed", "Failed"],
                ["pending", "Not Sent"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setWhatsappFilter(key);
                  void loadHistory({ filter: key });
                }}
                className={`px-3.5 py-2 min-h-[44px] sm:min-h-[36px] rounded-xl text-xs font-semibold transition-colors ${
                  whatsappFilter === key
                    ? "bg-violet-600 text-white"
                    : "bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => void loadHistory()}
              title="Refresh history"
              aria-label="Refresh transaction history"
              className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingHistory ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* History List */}
        {transactions.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 dark:text-zinc-500">
            No receipt transactions match this filter.
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-slate-50/80 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 border-b border-slate-200 dark:border-zinc-800 text-[11px] font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Date &amp; Source</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">RRN / UPI ID</th>
                    <th className="px-5 py-3">WhatsApp SMS</th>
                    <th className="px-5 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="px-5 py-3.5 align-top">
                        <div className="font-medium text-slate-800 dark:text-zinc-200 flex items-center gap-1 text-xs whitespace-nowrap">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {new Date(tx.created_at).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            tx.source === "telegram"
                              ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800"
                              : "bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800"
                          }`}
                        >
                          {tx.source}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        <div className="font-semibold text-slate-900 dark:text-zinc-100">
                          {tx.customer_name || "—"}
                        </div>
                        <div className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                          {tx.whatsapp_phone || tx.extracted_phone || "No mobile"}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        <div className="font-mono font-bold text-slate-900 dark:text-zinc-100 tabular-nums whitespace-nowrap">
                          {tx.amount !== null ? `₹${Number(tx.amount).toLocaleString("en-IN")}` : "—"}
                        </div>
                        <div className="text-[11px] capitalize text-slate-500 dark:text-zinc-400">{tx.tx_status}</div>
                      </td>
                      <td className="px-5 py-3.5 align-top">
                        <div className="font-mono text-xs text-slate-800 dark:text-zinc-200">
                          {tx.rrn_number || "—"}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate max-w-[200px]">
                          {tx.upi_id || "—"}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 align-top max-w-[180px]">
                        {tx.whatsapp_sent ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <CheckCircle2 className="h-3 w-3" />
                            Sent
                          </span>
                        ) : tx.whatsapp_error ? (
                          <div className="space-y-1">
                            <span
                              title={tx.whatsapp_error}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                            >
                              <AlertCircle className="h-3 w-3" />
                              Failed
                            </span>
                            <p className="text-[10px] text-rose-600 dark:text-rose-400 line-clamp-1" title={tx.whatsapp_error}>
                              {tx.whatsapp_error}
                            </p>
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            Not Sent
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 align-top text-right">
                        <button
                          type="button"
                          onClick={() => openTxModal(tx)}
                          className="inline-flex items-center gap-1 px-3 py-2 min-h-[36px] rounded-xl text-xs font-semibold bg-slate-100 dark:bg-zinc-800 hover:bg-violet-50 dark:hover:bg-violet-950/50 text-slate-700 dark:text-zinc-200 hover:text-violet-700 dark:hover:text-violet-300 transition-colors"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          {tx.whatsapp_sent ? "View SMS" : "Retry / SMS"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800/80">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-zinc-100 text-sm">
                        {tx.customer_name || "Unknown"}
                      </div>
                      <div className="text-xs font-mono text-slate-500 dark:text-zinc-400">
                        {tx.whatsapp_phone || tx.extracted_phone || "No mobile"} · {tx.source}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-900 dark:text-zinc-100 text-sm">
                        {tx.amount !== null ? `₹${Number(tx.amount).toLocaleString("en-IN")}` : "—"}
                      </div>
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          tx.whatsapp_sent
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                            : tx.whatsapp_error
                            ? "bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300"
                            : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {tx.whatsapp_sent ? "WA Sent" : tx.whatsapp_error ? "Failed" : "Not Sent"}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                    RRN: {tx.rrn_number || "—"}
                  </div>
                  {tx.whatsapp_error && !tx.whatsapp_sent && (
                    <div className="text-[11px] text-rose-600 dark:text-rose-400">{tx.whatsapp_error}</div>
                  )}
                  <button
                    type="button"
                    onClick={() => openTxModal(tx)}
                    className="w-full min-h-[44px] py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                  >
                    {tx.whatsapp_sent ? "View WhatsApp SMS Details" : "Retry / Send WhatsApp SMS"}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Telegram Bot Setup Info */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 shadow-xs flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
          <Bot className="h-5 w-5" />
        </div>
        <div className="space-y-1 text-xs">
          <h3 className="font-bold text-slate-900 dark:text-zinc-100">Telegram Bot Auto-Sender Ready</h3>
          <p className="text-slate-600 dark:text-zinc-400 leading-relaxed">
            Send any receipt photo or PDF to <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-zinc-800 rounded">@Gazi_OnlineBot</code> — it will analyze the receipt, send the WhatsApp confirmation automatically, and store the full transaction &amp; SMS record in the history table above.
          </p>
        </div>
      </div>

      {/* SMS Detail & Resend Modal */}
      <Modal
        isOpen={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title="Transaction & WhatsApp SMS Details"
        description={
          selectedTx
            ? `${selectedTx.customer_name || "Customer"} · RRN ${selectedTx.rrn_number || "—"}`
            : undefined
        }
        size="lg"
        closeOnBackdrop={false}
      >
        {selectedTx && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-zinc-950 p-3.5 rounded-xl border border-slate-200/80 dark:border-zinc-800">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-zinc-500 block">Amount</span>
                <span className="font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                  {selectedTx.amount !== null ? `₹${selectedTx.amount}` : "—"}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-zinc-500 block">Source</span>
                <span className="font-semibold capitalize text-slate-800 dark:text-zinc-200">{selectedTx.source}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-zinc-500 block">UPI ID</span>
                <span className="font-mono text-slate-800 dark:text-zinc-200 break-all">{selectedTx.upi_id || "—"}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-zinc-500 block">WA Status</span>
                <span className="font-semibold text-slate-800 dark:text-zinc-200">
                  {selectedTx.whatsapp_sent
                    ? `Sent (${selectedTx.whatsapp_sent_at ? new Date(selectedTx.whatsapp_sent_at).toLocaleString("en-IN") : ""})`
                    : selectedTx.whatsapp_error || "Not Sent"}
                </span>
              </div>
              {selectedTx.whatsapp_message_id && (
                <div className="col-span-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-zinc-500 block">
                    OpenWA Message ID
                  </span>
                  <span className="font-mono text-slate-700 dark:text-zinc-300">{selectedTx.whatsapp_message_id}</span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="receipt-modal-phone" className="font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                WhatsApp Mobile
              </label>
              <input
                id="receipt-modal-phone"
                type="tel"
                value={resendPhone}
                onChange={(e) => setResendPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full min-h-[44px] px-3 py-2 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label htmlFor="receipt-modal-sms" className="font-bold text-slate-700 dark:text-zinc-300 block mb-1">
                WhatsApp SMS Content
              </label>
              <textarea
                id="receipt-modal-sms"
                rows={7}
                value={resendMsg}
                onChange={(e) => setResendMsg(e.target.value)}
                className="w-full p-3 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-900 dark:text-zinc-100"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2.5 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-700"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleResendFromModal}
                disabled={isResending}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {isResending
                  ? "Sending..."
                  : selectedTx.whatsapp_sent
                  ? "Resend WhatsApp SMS"
                  : "Send WhatsApp SMS"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
