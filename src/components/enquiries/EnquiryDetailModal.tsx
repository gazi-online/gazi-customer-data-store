"use client";

import { useEffect, useState } from "react";
import {
  Send,
  ArrowRightCircle,
  Clock,
  MessageSquare,
  CheckCircle2,
  Phone,
} from "lucide-react";
import { notify as toast } from "@/lib/toast";
import { Modal } from "@/components/ui/Modal";
import {
  addEnquiryUpdate,
  convertEnquiryToServiceRequest,
  getEnquiryDetails,
  sendEnquiryFollowupWhatsApp,
} from "@/app/(dashboard)/enquiries/actions";
import type {
  EnquiryRow,
  EnquiryStatus,
  EnquiryUpdateRow,
} from "@/app/(dashboard)/enquiries/types";

interface EnquiryDetailModalProps {
  enquiry: EnquiryRow | null;
  onClose: () => void;
  onUpdated: () => void;
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function EnquiryDetailModal({
  enquiry,
  onClose,
  onUpdated,
}: EnquiryDetailModalProps) {
  if (!enquiry) return null;

  return (
    <EnquiryDetailModalContent
      key={enquiry.id}
      enquiry={enquiry}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}

function EnquiryDetailModalContent({
  enquiry,
  onClose,
  onUpdated,
}: {
  enquiry: EnquiryRow;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [updates, setUpdates] = useState<EnquiryUpdateRow[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [status, setStatus] = useState<EnquiryStatus>(enquiry.status);
  const [note, setNote] = useState("");
  const [followUpAt, setFollowUpAt] = useState(() =>
    toDatetimeLocalValue(enquiry.follow_up_at)
  );
  const [quotedAmount, setQuotedAmount] = useState(() =>
    enquiry.quoted_amount !== null && enquiry.quoted_amount !== undefined
      ? String(enquiry.quoted_amount)
      : ""
  );
  const [sendWhatsApp, setSendWhatsApp] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [isSendingReminder, setIsSendingReminder] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getEnquiryDetails(enquiry.id)
      .then((res) => {
        if (!cancelled) {
          setUpdates(res.updates || []);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enquiry.id]);

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      toast.error("Please enter an update note.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await addEnquiryUpdate({
        enquiry_id: enquiry.id,
        status,
        note: note.trim(),
        follow_up_at: followUpAt,
        quoted_amount: quotedAmount ? Number(quotedAmount) : null,
        sendWhatsApp,
      });

      if (res.error) {
        toast.error(res.error);
        return;
      }

      toast.success(
        res.whatsappSent
          ? "Update saved & WhatsApp notification sent!"
          : "Enquiry update saved!"
      );
      setNote("");
      const refreshed = await getEnquiryDetails(enquiry.id);
      setUpdates(refreshed.updates || []);
      onUpdated();
    } catch {
      toast.error("Failed to save update.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickFollowupWhatsApp = async () => {
    setIsSendingReminder(true);
    try {
      const res = await sendEnquiryFollowupWhatsApp(enquiry.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Follow-up reminder sent on WhatsApp!");
      const refreshed = await getEnquiryDetails(enquiry.id);
      setUpdates(refreshed.updates || []);
      onUpdated();
    } catch {
      toast.error("Failed to send WhatsApp follow-up.");
    } finally {
      setIsSendingReminder(false);
    }
  };

  const handleConvert = async () => {
    setIsConverting(true);
    try {
      const res = await convertEnquiryToServiceRequest(enquiry.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        res.requestId
          ? "Converted to Customer & Service Request!"
          : "Converted to Customer Profile!"
      );
      onUpdated();
      onClose();
    } catch {
      toast.error("Conversion failed.");
    } finally {
      setIsConverting(false);
    }
  };

  const fieldCls =
    "w-full min-h-[44px] px-3 py-2 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500";

  return (
    <Modal
      isOpen={!!enquiry}
      onClose={onClose}
      title={enquiry.subject}
      description={`${enquiry.enquiry_number} · ${enquiry.customer_name} (${enquiry.phone})`}
      size="2xl"
      disableClose={isSaving || isConverting}
      icon={
        <div className="h-9 w-9 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center">
          <Phone className="h-4 w-4" />
        </div>
      }
    >
      <div className="space-y-6">
        {/* Quick Actions Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleQuickFollowupWhatsApp}
            disabled={isSendingReminder}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors disabled:opacity-60"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {isSendingReminder ? "Sending..." : "Send Follow-up Reminder on WhatsApp"}
          </button>

          {enquiry.status !== "converted" && (
            <button
              type="button"
              onClick={handleConvert}
              disabled={isConverting}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-violet-600 text-white hover:bg-violet-700 transition-colors disabled:opacity-60"
            >
              <ArrowRightCircle className="h-3.5 w-3.5" />
              {isConverting
                ? "Converting..."
                : enquiry.service_id
                ? "Convert to Service Request"
                : "Convert to Customer"}
            </button>
          )}
        </div>

        {enquiry.details && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 text-sm text-slate-700 dark:text-zinc-300">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1">
              Initial Enquiry Details
            </div>
            {enquiry.details}
          </div>
        )}

        {/* Add Update / Follow-up Form */}
        <form
          onSubmit={handleSaveUpdate}
          className="p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-950/50 space-y-4"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Post Update / Schedule Follow-up
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="upd-status"
                className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1"
              >
                Status
              </label>
              <select
                id="upd-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as EnquiryStatus)}
                className={fieldCls}
              >
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="follow_up">Follow-up</option>
                <option value="quoted">Quoted</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="upd-followup"
                className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1"
              >
                Next Follow-up
              </label>
              <input
                id="upd-followup"
                type="datetime-local"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
                className={fieldCls}
              />
            </div>

            <div>
              <label
                htmlFor="upd-quoted"
                className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1"
              >
                Quoted Price (₹)
              </label>
              <input
                id="upd-quoted"
                type="number"
                min="0"
                step="0.01"
                value={quotedAmount}
                onChange={(e) => setQuotedAmount(e.target.value)}
                placeholder="Optional"
                className={fieldCls}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="upd-note"
              className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1"
            >
              Update Message / Follow-up Note *
            </label>
            <textarea
              id="upd-note"
              rows={2}
              required
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Fees ₹250, Aadhaar & 2 photos required. Customer will visit tomorrow."
              className="w-full px-3 py-2.5 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 resize-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-zinc-300 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={sendWhatsApp}
                onChange={(e) => setSendWhatsApp(e.target.checked)}
                className="h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>Send this update to customer on WhatsApp</span>
            </label>

            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              {isSaving ? "Saving..." : "Save Update"}
            </button>
          </div>
        </form>

        {/* Timeline */}
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-3">
            Update &amp; Follow-up Timeline
          </div>

          {loadingHistory ? (
            <div className="text-xs text-slate-400 dark:text-zinc-500 py-4">Loading history...</div>
          ) : updates.length === 0 ? (
            <div className="text-xs text-slate-400 dark:text-zinc-500 py-4">No updates logged yet.</div>
          ) : (
            <div className="space-y-3">
              {updates.map((u) => (
                <div
                  key={u.id}
                  className="p-3.5 rounded-xl border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
                        {u.update_type.replace("_", " ")}
                      </span>
                      {u.new_status && (
                        <span className="text-[11px] font-semibold text-violet-700 dark:text-violet-400">
                          Status: {u.new_status.replace("_", " ")}
                        </span>
                      )}
                      {u.whatsapp_sent && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          WhatsApp Sent
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 dark:text-zinc-500 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(u.created_at).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-zinc-200">{u.note}</p>
                  {u.follow_up_at && (
                    <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                      Follow-up set for:{" "}
                      {new Date(u.follow_up_at).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
