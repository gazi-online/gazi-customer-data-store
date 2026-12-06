"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Receipt, Loader2 } from "lucide-react";
import { generateInvoiceForRequest } from "@/app/(dashboard)/requests/actions";
import { notify as toast } from "@/lib/toast";
import { Modal } from "@/components/ui/Modal";

interface GenerateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  customerName: string;
  serviceName: string;
  defaultAmount: number;
  isAdditional?: boolean;
}

export function GenerateInvoiceModal({
  isOpen,
  onClose,
  requestId,
  customerName,
  serviceName,
  defaultAmount,
  isAdditional = false,
}: GenerateInvoiceModalProps) {
  const router = useRouter();
  const [description, setDescription] = useState(serviceName || "Service Fee");
  const [amount, setAmount] = useState<number | "">(
    defaultAmount > 0 ? defaultAmount : 0
  );
  const [status, setStatus] = useState<"issued" | "draft">("issued");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Idempotency Key Client Contract:
  // Reused across retries of the same transaction; regenerated on confirmation or when a new modal transaction is opened.
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!description.trim()) {
      toast.error("Line item description is required.");
      return;
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount < 0) {
      toast.error("Invoice amount cannot be negative.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await generateInvoiceForRequest({
        requestId,
        idempotencyKey: idempotencyKeyRef.current,
        description: description.trim(),
        amount: numAmount,
        status,
        notes: notes.trim() || undefined,
      });

      if (!res.success) {
        // Network or validation/business error: preserve key so user retry safely reuses it
        toast.error(res.error || "Failed to generate invoice.");
        return;
      }

      toast.success(
        res.data?.invoice_number
          ? `Invoice ${res.data.invoice_number} created successfully.`
          : "Invoice generated successfully."
      );
      // Success confirmed: regenerate key for next logical invoice transaction
      idempotencyKeyRef.current = crypto.randomUUID();
      onClose();
      router.refresh();
    } catch {
      // Network/unexpected error: preserve key for safe retry
      toast.error("An unexpected error occurred while generating the invoice.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={isAdditional ? "Create Additional Invoice" : "Generate Invoice"}
      description={customerName}
      size="md"
      closeOnBackdrop={false}
      headerIcon={
        <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
          <Receipt className="h-5 w-5" />
        </div>
      }
    >
      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Service info summary */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/40 border border-slate-200/60 dark:border-zinc-700/60 space-y-1">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
              Service Request
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              {serviceName}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label htmlFor="gen-inv-desc" className="font-semibold text-slate-700 dark:text-zinc-300">
              Line Item Description *
            </label>
            <input
              id="gen-inv-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <label htmlFor="gen-inv-amount" className="font-semibold text-slate-700 dark:text-zinc-300">
              Amount (₹) *
            </label>
            <input
              id="gen-inv-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) =>
                setAmount(e.target.value === "" ? "" : Number(e.target.value))
              }
              disabled={isSubmitting}
              className="w-full min-h-[44px] px-3 py-2 text-sm font-bold bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 tabular-nums"
              required
            />
          </div>

          {/* Status Selection */}
          <div className="space-y-1.5">
            <span className="font-semibold text-slate-700 dark:text-zinc-300 block">
              Initial Invoice Status
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatus("issued")}
                disabled={isSubmitting}
                className={`py-2 px-3 min-h-[44px] rounded-xl border font-bold text-xs transition-all ${
                  status === "issued"
                    ? "bg-blue-50 border-blue-500 text-blue-700 dark:bg-blue-950/40 dark:border-blue-400 dark:text-blue-300"
                    : "border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                }`}
              >
                Issued (Ready to Pay)
              </button>
              <button
                type="button"
                onClick={() => setStatus("draft")}
                disabled={isSubmitting}
                className={`py-2 px-3 min-h-[44px] rounded-xl border font-bold text-xs transition-all ${
                  status === "draft"
                    ? "bg-amber-50 border-amber-500 text-amber-700 dark:bg-amber-950/40 dark:border-amber-400 dark:text-amber-300"
                    : "border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800"
                }`}
              >
                Draft (Review First)
              </button>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-zinc-500">
              {status === "issued"
                ? "Issued invoices create official customer debt and accept immediate payment."
                : "Draft invoices are uncommitted and must be issued before recording payments."}
            </p>
          </div>

          {/* Optional Notes */}
          <div className="space-y-1.5">
            <label htmlFor="gen-inv-notes" className="font-semibold text-slate-700 dark:text-zinc-300">
              Notes (Optional)
            </label>
            <textarea
              id="gen-inv-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isSubmitting}
              rows={2}
              placeholder="Add payment terms or instructions..."
              className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 border border-slate-200 dark:border-zinc-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 min-h-[44px] text-slate-600 dark:text-zinc-400 font-semibold hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isSubmitting ? "Generating..." : "Generate Invoice"}</span>
            </button>
          </div>
      </form>
    </Modal>
  );
}
