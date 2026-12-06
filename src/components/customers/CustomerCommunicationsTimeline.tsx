"use client";

import React, { useState, useTransition, useEffect } from "react";
import {
  MessageSquare,
  Plus,
  Clock,
  Send,
} from "lucide-react";
import {
  recordCommunication,
  getCustomerCommunications,
} from "@/app/(dashboard)/communications/actions";
import { sendWhatsAppMessageAction } from "@/app/(dashboard)/communications/whatsapp-actions";
import {
  CommunicationChannel,
  CommunicationDirection,
  CommunicationOutcome,
} from "@/lib/communications/communicationEngine";
import { notify as toast } from "@/lib/toast";
import { Modal } from "@/components/ui/Modal";

export interface CustomerCommunicationItem {
  id: string;
  customer_id: string;
  customer_service_id?: string | null;
  channel: string;
  direction: string;
  template_key?: string | null;
  message_snapshot?: string | null;
  outcome: string;
  notes?: string | null;
  communicated_at: string;
  created_at: string;
}

interface CustomerCommunicationsTimelineProps {
  customerId: string;
  customerName?: string;
  initialCommunications?: CustomerCommunicationItem[];
}

export function CustomerCommunicationsTimeline({
  customerId,
  customerName = "Customer",
  initialCommunications = [],
}: CustomerCommunicationsTimelineProps) {
  const [communications, setCommunications] = useState<CustomerCommunicationItem[]>(initialCommunications);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isWaModalOpen, setIsWaModalOpen] = useState(false);
  const [waMessage, setWaMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const [channel, setChannel] = useState<CommunicationChannel>("phone");
  const [direction, setDirection] = useState<CommunicationDirection>("outbound");
  const [outcome, setOutcome] = useState<CommunicationOutcome>("contacted");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (initialCommunications.length === 0) {
      getCustomerCommunications(customerId).then(setCommunications);
    }
  }, [customerId, initialCommunications]);

  const handleSendWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waMessage.trim()) {
      toast.error("Please enter a message");
      return;
    }
    startTransition(async () => {
      try {
        const res = await sendWhatsAppMessageAction({
          customerId,
          message: waMessage,
        });
        toast.success("WhatsApp message sent!");
        if (res.communication) {
          setCommunications((prev) => [res.communication as CustomerCommunicationItem, ...prev]);
        }
        setIsWaModalOpen(false);
        setWaMessage("");
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to send WhatsApp message");
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        const saved = await recordCommunication({
          customerId,
          channel,
          direction,
          outcome,
          notes: notes.trim() || null,
        });
        toast.success("Outreach recorded!");
        setCommunications((prev) => [saved as CustomerCommunicationItem, ...prev]);
        setIsModalOpen(false);
        setNotes("");
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to record communication";
        toast.error(message);
      }
    });
  };

  const getChannelBadge = (ch: string) => {
    switch (ch) {
      case "whatsapp":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700">WhatsApp</span>;
      case "phone":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">Phone Call</span>;
      case "in_person":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">In Person</span>;
      case "sms":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">SMS</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">{ch}</span>;
    }
  };

  const getOutcomeBadge = (out: string) => {
    switch (out) {
      case "contacted":
        return <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Contacted</span>;
      case "will_visit":
        return <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Will Visit Shop</span>;
      case "docs_awaited":
        return <span className="text-amber-600 dark:text-amber-400 font-semibold">Documents Awaited</span>;
      case "no_answer":
        return <span className="text-rose-600 dark:text-rose-400 font-semibold">No Answer</span>;
      case "resolved":
        return <span className="text-emerald-700 dark:text-emerald-400 font-bold">Resolved</span>;
      default:
        return <span className="text-slate-600 dark:text-zinc-400 font-medium">{out}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            Communication &amp; Outreach History
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Log of WhatsApp messages, phone calls, visits, and customer reminders.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsWaModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            <Send className="h-3.5 w-3.5" />
            Send WhatsApp
          </button>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Outreach
          </button>
        </div>
      </div>

      {communications.length === 0 ? (
        <div className="p-8 text-center border-2 border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl">
          <MessageSquare className="h-8 w-8 text-slate-400 dark:text-zinc-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">No communication history logged yet</p>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 max-w-sm mx-auto">
            Log calls, WhatsApp conversations, or in-person visits with {customerName} to maintain a clean operational record.
          </p>
        </div>
      ) : (
        <div className="relative border-l border-slate-200 dark:border-zinc-800 ml-4 space-y-6">
          {communications.map((c) => (
            <div key={c.id} className="relative pl-6">
              <div className="absolute -left-2 top-1.5 w-4 h-4 rounded-full bg-violet-100 dark:bg-violet-950 border-2 border-violet-600 dark:border-violet-400 flex items-center justify-center" />
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-4 shadow-xs space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    {getChannelBadge(c.channel)}
                    <span className="text-slate-400 dark:text-zinc-600">•</span>
                    <span className="text-slate-500 dark:text-zinc-400 font-medium capitalize">{c.direction}</span>
                    <span className="text-slate-400 dark:text-zinc-600">•</span>
                    {getOutcomeBadge(c.outcome)}
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-zinc-500 flex items-center gap-1 tabular-nums">
                    <Clock className="h-3 w-3" />
                    {new Date(c.communicated_at).toLocaleString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>

                {c.message_snapshot && (
                  <div className="bg-slate-50 dark:bg-zinc-950 p-2.5 rounded-xl text-slate-700 dark:text-zinc-300 font-mono text-[11px] leading-relaxed border border-slate-100 dark:border-zinc-800">
                    &quot;{c.message_snapshot}&quot;
                  </div>
                )}

                {c.notes && (
                  <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                    {c.notes}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LOG OUTREACH MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Log Customer Outreach"
        description={`Customer: ${customerName}`}
        size="md"
        closeOnBackdrop={false}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="cust-comm-channel" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                Channel
              </label>
              <select
                id="cust-comm-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as CommunicationChannel)}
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
              <label htmlFor="cust-comm-direction" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                Direction
              </label>
              <select
                id="cust-comm-direction"
                value={direction}
                onChange={(e) => setDirection(e.target.value as CommunicationDirection)}
                className="w-full min-h-[44px] text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-slate-800 dark:text-zinc-100"
              >
                <option value="outbound">Outbound (Shop → Customer)</option>
                <option value="inbound">Inbound (Customer → Shop)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="cust-comm-outcome" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Outcome
            </label>
            <select
              id="cust-comm-outcome"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as CommunicationOutcome)}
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
            <label htmlFor="cust-comm-notes" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Notes / Details
            </label>
            <textarea
              id="cust-comm-notes"
              rows={3}
              placeholder="Details of conversation or agreement..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 min-h-[44px] text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 min-h-[44px] bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
            >
              {isPending ? "Saving..." : "Save Log"}
            </button>
          </div>
        </form>
      </Modal>

      {/* WHATSAPP MODAL */}
      <Modal
        isOpen={isWaModalOpen}
        onClose={() => setIsWaModalOpen(false)}
        title="Send WhatsApp Message"
        description={`To: ${customerName}`}
        size="md"
        closeOnBackdrop={false}
      >
        <form onSubmit={handleSendWhatsApp} className="space-y-4">
          <div className="space-y-1">
            <label htmlFor="cust-wa-message" className="text-xs font-bold text-slate-700 dark:text-zinc-300">
              Message
            </label>
            <textarea
              id="cust-wa-message"
              rows={4}
              placeholder={`Namaskar ${customerName}, ...`}
              value={waMessage}
              onChange={(e) => setWaMessage(e.target.value)}
              className="w-full text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsWaModalOpen(false)}
              className="px-4 py-2 min-h-[44px] text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-5 py-2 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors inline-flex items-center gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              {isPending ? "Sending..." : "Send WhatsApp"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
