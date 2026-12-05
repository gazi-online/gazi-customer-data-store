import Link from "next/link";
import { Users, FileText, Clock, RefreshCw, TrendingUp, ArrowRight, AlertTriangle, Calendar, CalendarClock } from "lucide-react";
import type { DashboardMetrics } from "@/app/(dashboard)/dashboard/actions";
import { tokens } from "@/lib/design-tokens";

interface DashboardKpisProps {
  metrics: DashboardMetrics;
}

export function DashboardKpis({ metrics }: DashboardKpisProps) {
  const {
    totalCustomers,
    newThisMonth,
    documentsStored,
    syncedThisWeek,
    pendingVerification,
    renewalsDue,
    followupsDueToday = 0,
    followupsOverdue = 0,
    followupsUpcoming = 0,
  } = metrics;

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5" aria-label="Key Performance Indicators">
      {/* KPI 1: Total Customers */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-zinc-800 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden group">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className={tokens.typography.cardLabel}>
              Total Customers
            </span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
              <Users className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-[28px] lg:text-[30px] font-bold text-slate-900 dark:text-zinc-100 tracking-tight font-mono truncate">
              {totalCustomers.toLocaleString("en-IN")}
            </div>
            <div className="flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] sm:text-[11px] font-medium border border-emerald-100 dark:border-emerald-800/60 shrink-0">
              <TrendingUp className="h-3 w-3" />
              <span>Active</span>
            </div>
          </div>
        </div>

        {/* Trend & Sparkline Micro Row */}
        <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800">
          <span className="text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400 font-medium">
            +{newThisMonth} this month
          </span>
          <span className="sr-only">
            Monthly customer growth trend: {newThisMonth} new customers added this month.
          </span>
          {/* Inline SVG Sparkline */}
          <svg className="w-20 sm:w-24 h-6 stroke-indigo-500 fill-none shrink-0" preserveAspectRatio="none" viewBox="0 0 100 24" aria-hidden="true">
            <path d="M0 18 Q 20 16, 40 10 T 70 12 T 100 3" strokeLinecap="round" strokeWidth="2" />
          </svg>
        </div>
      </div>

      {/* KPI 2: Documents Stored */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-zinc-800 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:shadow-md transition-all flex flex-col justify-between group">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className={tokens.typography.cardLabel}>
              Documents Stored
            </span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-[28px] lg:text-[30px] font-bold text-slate-900 dark:text-zinc-100 tracking-tight font-mono truncate">
              {documentsStored.toLocaleString("en-IN")}
            </div>
            <span className="text-[10px] sm:text-[11px] font-medium px-2 sm:px-2.5 py-0.5 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded-full border border-blue-100 dark:border-blue-800/60 shrink-0">
              Safe Vault
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-1.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
          <div className="flex justify-between text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400 font-medium">
            <span>+{syncedThisWeek} synced this week</span>
            <span className="font-semibold text-slate-600 dark:text-zinc-300 text-xs">Encrypted</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden" role="progressbar" aria-valuenow={100} aria-valuemin={0} aria-valuemax={100} aria-label="Vault encryption status">
            <div className="bg-blue-600 h-full rounded-full w-full" />
          </div>
        </div>
      </div>

      {/* KPI 3: Pending Verification */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-zinc-800 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:shadow-md transition-all flex flex-col justify-between group">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className={tokens.typography.cardLabel}>
              Pending Verification
            </span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-[28px] lg:text-[30px] font-bold text-slate-900 dark:text-zinc-100 tracking-tight font-mono truncate">
              {pendingVerification.toLocaleString("en-IN")}
            </div>
            <span className="text-[10px] sm:text-[11px] font-medium px-2 sm:px-2.5 py-0.5 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 rounded-full border border-amber-200/60 dark:border-amber-800/60 shrink-0">
              {pendingVerification > 0 ? "Requires Review" : "Up to date"}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800">
          <span className="text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400 font-medium">
            {pendingVerification > 0 ? "Review queued" : "All verified"}
          </span>
          <Link
            href="/documents"
            className="text-[11px] sm:text-[12px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 hover:underline inline-flex items-center gap-0.5 min-h-[44px] sm:min-h-[32px] py-1"
          >
            Process queue <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* KPI 4: Renewals Due */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-zinc-800 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:shadow-md transition-all flex flex-col justify-between group">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className={tokens.typography.cardLabel}>
              Renewals Due
            </span>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0">
              <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl sm:text-[28px] lg:text-[30px] font-bold text-slate-900 dark:text-zinc-100 tracking-tight font-mono truncate">
              {renewalsDue.toLocaleString("en-IN")}
            </div>
            <span className="text-[10px] sm:text-[11px] font-medium px-2 sm:px-2.5 py-0.5 bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 rounded-full border border-purple-200/60 dark:border-purple-800/60 shrink-0">
              Next 30 Days
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100 dark:border-zinc-800">
          <span className="text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400 font-medium">
            {renewalsDue > 0 ? "Action recommended" : "No pending expiries"}
          </span>
          <Link
            href="/documents?renewal=30d"
            className="text-[11px] sm:text-[12px] font-semibold text-purple-600 dark:text-purple-400 hover:text-purple-700 hover:underline inline-flex items-center gap-0.5 min-h-[44px] sm:min-h-[32px] py-1"
          >
            View Documents <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Operations Desk Dispatch Card */}
      <div className="sm:col-span-2 lg:col-span-4 bg-white dark:bg-zinc-900 rounded-[16px] sm:rounded-[18px] p-4 sm:p-5 border border-slate-200 dark:border-zinc-800 shadow-[0_4px_18px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 tracking-wide truncate">
              Daily Operations Desk
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Live follow-up pipeline & document renewals in Asia/Kolkata
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 w-full md:w-auto">
          {/* Overdue */}
          <Link
            href="/requests?followup=overdue"
            className={`min-h-[48px] px-3 py-2 rounded-xl border transition-all flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:ring-offset-2 dark:focus:ring-offset-zinc-900 ${
              followupsOverdue > 0
                ? "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 hover:bg-rose-100/70 dark:hover:bg-rose-900/50 hover:border-rose-300 text-rose-700 dark:text-rose-300"
                : "bg-slate-50/70 dark:bg-zinc-800/40 border-slate-200/70 dark:border-zinc-700/60 hover:bg-slate-100/70 dark:hover:bg-zinc-800/70 hover:border-slate-300 dark:hover:border-zinc-600 text-slate-600 dark:text-zinc-300"
            }`}
          >
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                followupsOverdue > 0 ? "text-rose-600/80 dark:text-rose-400" : "text-slate-400 dark:text-zinc-400"
              }`}
            >
              Overdue
            </span>
            <div className="flex items-baseline justify-between mt-1">
              <span
                className={`text-base sm:text-lg font-bold font-mono ${
                  followupsOverdue > 0 ? "text-rose-700 dark:text-rose-200" : "text-slate-900 dark:text-zinc-100"
                }`}
              >
                {followupsOverdue}
              </span>
              {followupsOverdue > 0 ? (
                <AlertTriangle className="h-3.5 w-3.5 text-rose-500 dark:text-rose-400 shrink-0 ml-1" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-slate-300 dark:text-zinc-600 shrink-0 ml-1" />
              )}
            </div>
          </Link>

          {/* Due Today */}
          <Link
            href="/requests?followup=today"
            className={`min-h-[48px] px-3 py-2 rounded-xl border transition-all flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:ring-offset-2 dark:focus:ring-offset-zinc-900 ${
              followupsDueToday > 0
                ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 hover:bg-amber-100/70 dark:hover:bg-amber-900/50 hover:border-amber-300 text-amber-800 dark:text-amber-300"
                : "bg-slate-50/70 dark:bg-zinc-800/40 border-slate-200/70 dark:border-zinc-700/60 hover:bg-slate-100/70 dark:hover:bg-zinc-800/70 hover:border-slate-300 dark:hover:border-zinc-600 text-slate-600 dark:text-zinc-300"
            }`}
          >
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                followupsDueToday > 0 ? "text-amber-700/80 dark:text-amber-400" : "text-slate-400 dark:text-zinc-400"
              }`}
            >
              Due Today
            </span>
            <div className="flex items-baseline justify-between mt-1">
              <span
                className={`text-base sm:text-lg font-bold font-mono ${
                  followupsDueToday > 0 ? "text-amber-800 dark:text-amber-200" : "text-slate-900 dark:text-zinc-100"
                }`}
              >
                {followupsDueToday}
              </span>
              <Clock
                className={`h-3.5 w-3.5 shrink-0 ml-1 ${
                  followupsDueToday > 0 ? "text-amber-500 dark:text-amber-400" : "text-slate-300 dark:text-zinc-600"
                }`}
              />
            </div>
          </Link>

          {/* Upcoming */}
          <Link
            href="/requests?followup=upcoming"
            className={`min-h-[48px] px-3 py-2 rounded-xl border transition-all flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:ring-offset-2 dark:focus:ring-offset-zinc-900 ${
              followupsUpcoming > 0
                ? "bg-sky-50/60 dark:bg-sky-950/30 border-sky-200/70 dark:border-sky-900/50 hover:bg-sky-100/60 dark:hover:bg-sky-900/40 hover:border-sky-300 text-sky-800 dark:text-sky-300"
                : "bg-slate-50/70 dark:bg-zinc-800/40 border-slate-200/70 dark:border-zinc-700/60 hover:bg-slate-100/70 dark:hover:bg-zinc-800/70 hover:border-slate-300 dark:hover:border-zinc-600 text-slate-600 dark:text-zinc-300"
            }`}
          >
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                followupsUpcoming > 0 ? "text-sky-700/80 dark:text-sky-400" : "text-slate-400 dark:text-zinc-400"
              }`}
            >
              Upcoming
            </span>
            <div className="flex items-baseline justify-between mt-1">
              <span
                className={`text-base sm:text-lg font-bold font-mono ${
                  followupsUpcoming > 0 ? "text-sky-800 dark:text-sky-200" : "text-slate-900 dark:text-zinc-100"
                }`}
              >
                {followupsUpcoming}
              </span>
              <Calendar
                className={`h-3.5 w-3.5 shrink-0 ml-1 ${
                  followupsUpcoming > 0 ? "text-sky-500 dark:text-sky-400" : "text-slate-300 dark:text-zinc-600"
                }`}
              />
            </div>
          </Link>

          {/* Renewals Due */}
          <Link
            href="/documents?renewal=30d"
            className={`min-h-[48px] px-3 py-2 rounded-xl border transition-all flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:ring-offset-2 dark:focus:ring-offset-zinc-900 ${
              renewalsDue > 0
                ? "bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900/60 hover:bg-purple-100/70 dark:hover:bg-purple-900/50 hover:border-purple-300 text-purple-700 dark:text-purple-300"
                : "bg-slate-50/70 dark:bg-zinc-800/40 border-slate-200/70 dark:border-zinc-700/60 hover:bg-slate-100/70 dark:hover:bg-zinc-800/70 hover:border-slate-300 dark:hover:border-zinc-600 text-slate-600 dark:text-zinc-300"
            }`}
          >
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                renewalsDue > 0 ? "text-purple-600/80 dark:text-purple-400" : "text-slate-400 dark:text-zinc-400"
              }`}
            >
              30d Expiries
            </span>
            <div className="flex items-baseline justify-between mt-1">
              <span
                className={`text-base sm:text-lg font-bold font-mono ${
                  renewalsDue > 0 ? "text-purple-700 dark:text-purple-200" : "text-slate-900 dark:text-zinc-100"
                }`}
              >
                {renewalsDue}
              </span>
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ml-1 ${
                  renewalsDue > 0 ? "text-purple-500 dark:text-purple-400" : "text-slate-300 dark:text-zinc-600"
                }`}
              />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}

