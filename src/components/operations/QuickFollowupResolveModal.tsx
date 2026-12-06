"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, Calendar, AlertCircle, Loader2 } from "lucide-react";
import { completeFollowup, rescheduleFollowup } from "@/app/(dashboard)/requests/actions";
import type { OperationAlert } from "@/lib/operations/operationsInboxQuery";
import { notify as toast } from "@/lib/toast";
import { Modal } from "@/components/ui/Modal";

interface QuickFollowupResolveModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "complete" | "reschedule";
  alert: OperationAlert | null;
  onSuccess: () => void;
}

export function QuickFollowupResolveModal(props: QuickFollowupResolveModalProps) {
  if (!props.isOpen || !props.alert) return null;

  return (
    <QuickFollowupResolveDialog
      key={`${props.alert.followupId || props.alert.id}-${props.mode}`}
      {...props}
      alert={props.alert}
    />
  );
}

function QuickFollowupResolveDialog({
  onClose,
  mode,
  alert,
  onSuccess,
}: QuickFollowupResolveModalProps & { alert: OperationAlert }) {
  const [resolutionNote, setResolutionNote] = useState("");
  const [newNote, setNewNote] = useState(alert.followupNote || "");
  const [newFollowUpAt, setNewFollowUpAt] = useState(() => {
    if (mode === "reschedule") {
      try {
        const baseDate = alert.dueDate ? new Date(alert.dueDate) : new Date();
        const target = new Date(baseDate.getTime() + 24 * 60 * 60 * 1000);
        const pad = (n: number) => n.toString().padStart(2, "0");
        return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(
          target.getDate()
        )}T${pad(target.getHours())}:${pad(target.getMinutes())}`;
      } catch {
        return "";
      }
    }
    return "";
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const followupId = alert.followupId;
  const requestId = alert.requestId || alert.customerServiceId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!followupId || !requestId) {
      setFormError("Missing follow-up or request reference ID.");
      return;
    }

    if (mode === "reschedule") {
      if (!newFollowUpAt) {
        setFormError("Please select a new follow-up date and time.");
        return;
      }
      const parsed = new Date(newFollowUpAt);
      if (isNaN(parsed.getTime())) {
        setFormError("Invalid follow-up date and time format.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (mode === "complete") {
        const res = await completeFollowup({
          followupId,
          requestId,
          resolutionNote: resolutionNote.trim() || undefined,
        });

        if (!res.success) {
          if (res.errorCode === "conflict") {
            toast.error(res.error || "Follow-up was already updated. Refreshing queue...");
            onSuccess();
            onClose();
            return;
          }
          setFormError(res.error || "Failed to complete follow-up.");
          toast.error(res.error || "Failed to complete follow-up.");
          return;
        }

        toast.success("Follow-up marked as completed.");
        onSuccess();
        onClose();
      } else {
        const res = await rescheduleFollowup({
          followupId,
          requestId,
          newFollowUpAt,
          newNote: newNote.trim() || undefined,
          resolutionNote: resolutionNote.trim() || undefined,
        });

        if (!res.success) {
          if (res.errorCode === "conflict") {
            toast.error(res.error || "Follow-up was already updated. Refreshing queue...");
            onSuccess();
            onClose();
            return;
          }
          setFormError(res.error || "Failed to reschedule follow-up.");
          toast.error(res.error || "Failed to reschedule follow-up.");
          return;
        }

        toast.success("Follow-up rescheduled successfully.");
        onSuccess();
        onClose();
      }
    } catch {
      setFormError("An unexpected error occurred. Please try again.");
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isComplete = mode === "complete";

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={isComplete ? "Complete Follow-up" : "Reschedule Follow-up"}
      description={
        isComplete
          ? "Mark scheduled customer task resolved directly"
          : "Postpone or schedule next customer outreach"
      }
      size="lg"
      disableClose={isSubmitting}
      icon={
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isComplete
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
              : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
          }`}
        >
          {isComplete ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
        </div>
      }
    >
        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Context Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-800/40 border border-slate-200/70 dark:border-zinc-800 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold text-slate-900 dark:text-zinc-100">
                {alert.customerName || "Customer"}
              </span>
              {alert.requestNumber && (
                <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-zinc-300 bg-white dark:bg-zinc-800 px-2 py-0.5 rounded border border-slate-200/80 dark:border-zinc-700">
                  Ref: {alert.requestNumber}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-slate-500 dark:text-zinc-400">
              <Calendar className="h-3.5 w-3.5" />
              <span>Target:</span>
              <span className="font-medium text-slate-700 dark:text-zinc-300">
                {alert.formattedDueDate || alert.dueDate || "Not set"}
              </span>
            </div>

            {alert.followupNote && (
              <div className="pt-1.5 border-t border-slate-200/60 dark:border-zinc-700/60 text-slate-600 dark:text-zinc-400 italic">
                &ldquo;{alert.followupNote}&rdquo;
              </div>
            )}
          </div>

          {/* Reschedule Mode: Date/Time Picker */}
          {!isComplete && (
            <div className="space-y-1.5">
              <label
                htmlFor="reschedule-datetime-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300"
              >
                New Follow-up Date & Time <span className="text-rose-500">*</span>
              </label>
              <input
                id="reschedule-datetime-input"
                type="datetime-local"
                value={newFollowUpAt}
                onChange={(e) => setNewFollowUpAt(e.target.value)}
                disabled={isSubmitting}
                required
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all disabled:opacity-50"
              />
            </div>
          )}

          {/* Reschedule Mode: Optional New Note */}
          {!isComplete && (
            <div className="space-y-1.5">
              <label
                htmlFor="reschedule-new-note"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300"
              >
                Follow-up Task Note <span className="text-slate-400 dark:text-zinc-500 font-normal">(Optional)</span>
              </label>
              <textarea
                id="reschedule-new-note"
                rows={2}
                placeholder="What action needs to be taken at the new time?"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all disabled:opacity-50 resize-none"
              />
            </div>
          )}

          {/* Resolution Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="resolution-note-input"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300"
            >
              {isComplete ? "Resolution Note" : "Reason for Rescheduling"}{" "}
              <span className="text-slate-400 dark:text-zinc-500 font-normal">(Optional)</span>
            </label>
            <textarea
              id="resolution-note-input"
              rows={2}
              placeholder={
                isComplete
                  ? "Outcome: e.g. Customer brought documents, OTP submitted, verified over phone..."
                  : "e.g. Customer requested call after 4 PM, bank server down today..."
              }
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none transition-all disabled:opacity-50 resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`inline-flex items-center justify-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-white shadow-xs transition-all disabled:opacity-50 ${
                isComplete
                  ? "bg-emerald-600 hover:bg-emerald-700 focus:ring-2 focus:ring-emerald-500"
                  : "bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-blue-500"
              }`}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isComplete ? "Mark Completed" : "Confirm Reschedule"}</span>
            </button>
          </div>
        </form>
    </Modal>
  );
}
