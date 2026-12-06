"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  CreditCard, 
  Plus, 
  Search, 
  Filter, 
  AlertTriangle,
  X,
  Printer
} from "lucide-react";
import { RecordPaymentModal } from "./RecordPaymentModal";
import { voidPayment, refundPayment, getPaymentFormOptions, PaymentListItem, PaymentFormCustomerOption, PaymentFormInvoiceOption } from "@/app/(dashboard)/payments/actions";
import { notify as toast } from "@/lib/toast";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";

interface PaymentsViewProps {
  payments: PaymentListItem[];
  customers?: PaymentFormCustomerOption[];
  openInvoices?: PaymentFormInvoiceOption[];
  initialSearch?: string;
  initialStatus?: string;
  initialMethod?: string;
}

function formatCurrency(amount: number) {
  return "₹" + Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function PaymentsView({
  payments,
  customers = [],
  openInvoices = [],
  initialSearch = "",
  initialStatus = "all",
  initialMethod = "all",
}: PaymentsViewProps) {
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isActionPending, setIsActionPending] = useState(false);
  const [isFetchingOptions, setIsFetchingOptions] = useState(false);
  const [loadedCustomerOptions, setLoadedCustomerOptions] = useState<Array<{ id: string; name: string; code?: string }>>([]);
  const [loadedInvoiceOptions, setLoadedInvoiceOptions] = useState<Array<{ id: string; invoice_number: string; due_amount: number }>>([]);
  const [confirmModal, setConfirmModal] = useState<{
    type: 'void_payment' | 'refund_payment';
    id: string;
    title: string;
    description: string;
  } | null>(null);

  const handleOpenRecordModal = async () => {
    setIsFetchingOptions(true);
    try {
      const { customers: custs, openInvoices: invs } = await getPaymentFormOptions();
      setLoadedCustomerOptions(
        custs.map((c) => ({
          id: c.id,
          name: `${c.first_name} ${c.middle_name ? c.middle_name + " " : ""}${c.last_name}`,
          code: c.customer_code || undefined,
        }))
      );
      setLoadedInvoiceOptions(
        invs.map((i) => ({
          id: i.id,
          invoice_number: i.invoice_number,
          due_amount: Number(i.due_amount),
        }))
      );
      setIsRecordModalOpen(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load payment options.";
      toast.error(message);
    } finally {
      setIsFetchingOptions(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmModal) return;

    try {
      setIsActionPending(true);
      if (confirmModal.type === 'void_payment') {
        const res = await voidPayment(confirmModal.id);
        if (res.error) {
          toast.error(res.error);
          return;
        }
        toast.success("Payment voided successfully!");
      } else if (confirmModal.type === 'refund_payment') {
        const res = await refundPayment(confirmModal.id);
        if (res.error) {
          toast.error(res.error);
          return;
        }
        toast.success("Payment refunded successfully!");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Action failed.";
      toast.error(msg);
    } finally {
      setIsActionPending(false);
      setConfirmModal(null);
    }
  };

  const customerOptions = customers.map((c) => ({
    id: c.id,
    name: `${c.first_name} ${c.middle_name ? c.middle_name + " " : ""}${c.last_name}`,
    code: c.customer_code || undefined,
  }));

  const invoiceOptions = openInvoices.map((i) => ({
    id: i.id,
    invoice_number: i.invoice_number,
    due_amount: Number(i.due_amount),
  }));

  return (
    <>
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-150">
      {/* Header */}
      <PageHeader
        title="Payments & Collections"
        description="Payment audit trail, atomic allocation logs & void/refund management."
        icon={<CreditCard className="mr-3 h-8 w-8 text-emerald-600 shrink-0" />}
        actions={
          <button
            onClick={handleOpenRecordModal}
            disabled={isFetchingOptions}
            className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-xs hover:shadow-sm transition-all"
          >
            <Plus className="mr-2 h-4 w-4" />
            {isFetchingOptions ? "Loading..." : "Record Payment"}
          </button>
        }
      />

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        <form method="GET" className="w-full flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              name="search"
              defaultValue={initialSearch}
              placeholder="Search payment #, ref # or customer..."
              className="w-full pl-10 pr-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-zinc-400 shrink-0" />
            <select
              name="status"
              aria-label="Filter by payment status"
              defaultValue={initialStatus}
              className="px-3 py-2 min-h-[44px] bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-900 dark:text-zinc-100"
            >
              <option value="all">All Statuses</option>
              <option value="recorded">Recorded</option>
              <option value="voided">Voided</option>
              <option value="refunded">Refunded</option>
            </select>

            <select
              name="method"
              aria-label="Filter by payment method"
              defaultValue={initialMethod}
              className="px-3 py-2 min-h-[44px] bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 text-zinc-900 dark:text-zinc-100"
            >
              <option value="all">All Methods</option>
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card</option>
              <option value="cheque">Cheque</option>
              <option value="other">Other</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 min-h-[44px] sm:min-h-0 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl text-sm font-semibold transition-colors"
            >
              Apply
            </button>

            {(Boolean(initialSearch) || (Boolean(initialStatus) && initialStatus !== "all") || (Boolean(initialMethod) && initialMethod !== "all")) && (
              <Link
                href="/payments"
                className="px-3 py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </Link>
            )}
          </div>
        </form>
      </div>

      {/* Payments Table */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
        {payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payments found"
            description="Record a payment or change search filters."
            action={
              <button
                onClick={handleOpenRecordModal}
                disabled={isFetchingOptions}
                className="inline-flex items-center px-4 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-60 text-white rounded-xl text-sm font-semibold transition-colors shadow-xs"
              >
                <Plus className="mr-1.5 h-4 w-4" /> {isFetchingOptions ? "Loading..." : "Record Payment"}
              </button>
            }
          />
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-zinc-900/80 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    <th className="py-3.5 px-4">Payment #</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4 text-right">Amount</th>
                    <th className="py-3.5 px-4 text-center">Method</th>
                    <th className="py-3.5 px-4">Reference</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4">Allocated Invoices</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {payments.map((pay: PaymentListItem) => {
                    const customerName = pay.customer
                      ? `${pay.customer.first_name} ${pay.customer.middle_name ? pay.customer.middle_name + " " : ""}${pay.customer.last_name}`
                      : "Unknown Customer";

                    const isRecorded = pay.status === "recorded";

                    return (
                      <tr
                        key={pay.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors group"
                      >
                        <td className="py-4 px-4 font-mono font-bold whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                          #{pay.payment_number}
                        </td>
                        <td className="py-4 px-4 font-medium text-slate-900 dark:text-zinc-100">
                          {pay.customer ? (
                            <Link
                              href={`/customers/${pay.customer.id}`}
                              className="hover:text-violet-600 transition-colors"
                            >
                              {customerName}
                            </Link>
                          ) : (
                            customerName
                          )}
                        </td>
                        <td className="py-4 px-4 text-zinc-600 dark:text-zinc-400 text-xs whitespace-nowrap tabular-nums">
                          {new Date(pay.payment_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                        </td>
                        <td className="py-4 px-4 text-right font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {formatCurrency(pay.amount)}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                            {pay.payment_method}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                          {pay.reference_number || "-"}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            isRecorded ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" :
                            pay.status === "voided" ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" :
                            "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          }`}>
                            {pay.status}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs">
                          {pay.allocations && pay.allocations.length > 0 ? (
                            <div className="space-y-1">
                              {pay.allocations.map((alloc) => (
                                <div key={alloc.id} className="flex items-center space-x-1 font-mono whitespace-nowrap">
                                  <Link
                                    href={`/invoices/${alloc.invoice?.id}`}
                                    className="text-blue-600 dark:text-blue-400 hover:underline font-bold whitespace-nowrap"
                                  >
                                    #{alloc.invoice?.invoice_number}
                                  </Link>
                                  <span className="text-zinc-400">({formatCurrency(alloc.amount)})</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-zinc-400 italic">Unallocated</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <Link
                              href={`/payments/${pay.id}/receipt`}
                              title={`Print receipt for payment #${pay.payment_number}`}
                              aria-label={`Print receipt for payment #${pay.payment_number}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 rounded-lg text-xs font-semibold transition-colors min-h-[30px]"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span>Receipt</span>
                            </Link>
                            {isRecorded ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setConfirmModal({
                                    type: 'void_payment',
                                    id: pay.id,
                                    title: `Void Payment #${pay.payment_number}`,
                                    description: `Are you sure you want to VOID payment #${pay.payment_number}? All associated invoice allocations will be recalculated.`,
                                  })}
                                  disabled={isActionPending}
                                  className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/30 dark:hover:bg-red-900/50 dark:text-red-400 rounded-lg text-xs font-semibold transition-colors"
                                >
                                  Void
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmModal({
                                    type: 'refund_payment',
                                    id: pay.id,
                                    title: `Refund Payment #${pay.payment_number}`,
                                    description: `Are you sure you want to REFUND payment #${pay.payment_number}? All associated invoice allocations will be recalculated.`,
                                  })}
                                  disabled={isActionPending}
                                  className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-600 dark:bg-amber-950/30 dark:hover:bg-amber-900/50 dark:text-amber-400 rounded-lg text-xs font-semibold transition-colors"
                                >
                                  Refund
                                </button>
                              </>
                            ) : (
                              <span className="text-xs text-zinc-400 italic">Locked</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View (< md) */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
              {payments.map((pay: PaymentListItem) => {
                const customerName = pay.customer
                  ? `${pay.customer.first_name} ${pay.customer.middle_name ? pay.customer.middle_name + " " : ""}${pay.customer.last_name}`
                  : "Unknown Customer";

                const isRecorded = pay.status === "recorded";

                return (
                  <div key={pay.id} className="p-4 flex flex-col gap-3 hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm block">
                          #{pay.payment_number}
                        </span>
                        {pay.customer ? (
                          <Link
                            href={`/customers/${pay.customer.id}`}
                            className="text-xs font-semibold text-slate-900 dark:text-zinc-100 hover:text-violet-600 truncate block mt-0.5"
                          >
                            {customerName}
                          </Link>
                        ) : (
                          <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400 truncate block mt-0.5">
                            {customerName}
                          </span>
                        )}
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                        isRecorded ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" :
                        pay.status === "voided" ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" :
                        "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}>
                        {pay.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-slate-50 dark:bg-zinc-800/40 p-2.5 rounded-xl">
                      <div>
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Amount</span>
                        <span className="text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {formatCurrency(pay.amount)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Method</span>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-zinc-200 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-200">
                          {pay.payment_method}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-zinc-500 dark:text-zinc-400 space-y-1">
                      <div className="flex justify-between tabular-nums">
                        <span>Date: {new Date(pay.payment_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                        {pay.reference_number && (
                          <span className="font-mono">Ref: {pay.reference_number}</span>
                        )}
                      </div>

                      {pay.allocations && pay.allocations.length > 0 && (
                        <div className="pt-1 flex items-center gap-1.5 flex-wrap">
                          <span className="text-zinc-400 text-[11px]">Allocated:</span>
                          {pay.allocations.map((alloc) => (
                            <Link
                              key={alloc.id}
                              href={`/invoices/${alloc.invoice?.id}`}
                              className="text-blue-600 dark:text-blue-400 font-mono text-[11px] hover:underline"
                            >
                              #{alloc.invoice?.invoice_number}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-zinc-800/60 flex items-center justify-end gap-2 flex-wrap">
                      <Link
                        href={`/payments/${pay.id}/receipt`}
                        title={`Print receipt for payment #${pay.payment_number}`}
                        aria-label={`Print receipt for payment #${pay.payment_number}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 rounded-lg text-xs font-semibold transition-colors"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Print Receipt</span>
                      </Link>
                      {isRecorded && (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmModal({
                              type: 'void_payment',
                              id: pay.id,
                              title: `Void Payment #${pay.payment_number}`,
                              description: `Are you sure you want to VOID payment #${pay.payment_number}? All associated invoice allocations will be recalculated.`,
                            })}
                            disabled={isActionPending}
                            className="px-3 py-2 min-h-[44px] bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/30 dark:hover:bg-red-900/50 dark:text-red-400 rounded-lg text-xs font-semibold transition-colors"
                          >
                            Void
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmModal({
                              type: 'refund_payment',
                              id: pay.id,
                              title: `Refund Payment #${pay.payment_number}`,
                              description: `Are you sure you want to REFUND payment #${pay.payment_number}? All associated invoice allocations will be recalculated.`,
                            })}
                            disabled={isActionPending}
                            className="px-3 py-2 min-h-[44px] bg-amber-50 hover:bg-amber-100 text-amber-600 dark:bg-amber-950/30 dark:hover:bg-amber-900/50 dark:text-amber-400 rounded-lg text-xs font-semibold transition-colors"
                          >
                            Refund
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>

      {/* Record Payment Modal */}
      <RecordPaymentModal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        customersList={loadedCustomerOptions.length > 0 ? loadedCustomerOptions : customerOptions}
        openInvoicesList={loadedInvoiceOptions.length > 0 ? loadedInvoiceOptions : invoiceOptions}
      />

      {/* Confirmation Modal */}
      <Modal
        isOpen={Boolean(confirmModal)}
        onClose={() => {
          if (!isActionPending) setConfirmModal(null);
        }}
        title={confirmModal?.title || ""}
        size="sm"
        closeOnBackdrop={false}
        headerIcon={<AlertTriangle className="h-5 w-5 text-amber-500" />}
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {confirmModal?.description}
          </p>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={() => setConfirmModal(null)}
              disabled={isActionPending}
              className="px-4 py-2 min-h-[44px] bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={executeConfirmedAction}
              disabled={isActionPending}
              className="px-5 py-2 min-h-[44px] bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-bold shadow-md transition-all disabled:opacity-50"
            >
              {isActionPending ? "Processing..." : "Yes, Confirm Action"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
