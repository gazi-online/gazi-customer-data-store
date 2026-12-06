import Link from "next/link";
import { UserPlus, Search, ClipboardList, Receipt, CreditCard, Upload, Bell, HelpCircle, ScanLine } from "lucide-react";
import { tokens } from "@/lib/design-tokens";

const SHORTCUTS = [
  {
    href: "/customers",
    label: "Find Customer",
    ariaLabel: "Search and manage customers",
    icon: Search,
    iconColor: "text-violet-600 dark:text-violet-400",
    hoverBorder: "hover:border-violet-300 dark:hover:border-violet-700",
    ring: "focus:ring-violet-500",
  },
  {
    href: "/requests",
    label: "Requests",
    ariaLabel: "Open service requests desk",
    icon: ClipboardList,
    iconColor: "text-indigo-600 dark:text-indigo-400",
    hoverBorder: "hover:border-indigo-300 dark:hover:border-indigo-700",
    ring: "focus:ring-indigo-500",
  },
  {
    href: "/invoices/new",
    label: "+ Invoice",
    ariaLabel: "Create new invoice",
    icon: Receipt,
    iconColor: "text-blue-600 dark:text-blue-400",
    hoverBorder: "hover:border-blue-300 dark:hover:border-blue-700",
    ring: "focus:ring-blue-500",
  },
  {
    href: "/payments",
    label: "Payments",
    ariaLabel: "View and record payments",
    icon: CreditCard,
    iconColor: "text-emerald-600 dark:text-emerald-400",
    hoverBorder: "hover:border-emerald-300 dark:hover:border-emerald-700",
    ring: "focus:ring-emerald-500",
  },
  {
    href: "/documents",
    label: "Documents",
    ariaLabel: "Open customer documents vault",
    icon: Upload,
    iconColor: "text-purple-600 dark:text-purple-400",
    hoverBorder: "hover:border-purple-300 dark:hover:border-purple-700",
    ring: "focus:ring-purple-500",
  },
  {
    href: "/operations",
    label: "Operations",
    ariaLabel: "Open operations follow-up inbox",
    icon: Bell,
    iconColor: "text-amber-500 dark:text-amber-400",
    hoverBorder: "hover:border-amber-300 dark:hover:border-amber-700",
    ring: "focus:ring-amber-500",
  },
  {
    href: "/enquiries",
    label: "Enquiries",
    ariaLabel: "Open customer enquiries and follow-ups",
    icon: HelpCircle,
    iconColor: "text-violet-600 dark:text-violet-400",
    hoverBorder: "hover:border-violet-300 dark:hover:border-violet-700",
    ring: "focus:ring-violet-500",
  },
  {
    href: "/receipts",
    label: "AEPS / UPI",
    ariaLabel: "Open AEPS and UPI receipt analyzer",
    icon: ScanLine,
    iconColor: "text-sky-600 dark:text-sky-400",
    hoverBorder: "hover:border-sky-300 dark:hover:border-sky-700",
    ring: "focus:ring-sky-500",
  },
] as const;

export function QuickActions() {
  return (
    <section className="flex flex-col gap-2.5" aria-label="Quick Actions">
      <div className="flex items-center justify-between">
        <span className={tokens.typography.cardLabel}>QUICK DESK ACTIONS</span>
        <span className="text-[11px] text-slate-400 dark:text-zinc-500 hidden sm:inline">
          High-frequency operator shortcuts
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <Link
          href="/customers/new"
          aria-label="Add new customer"
          className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 active:scale-[0.99] text-white px-3 sm:px-3.5 min-h-[44px] h-11 rounded-xl flex items-center justify-center gap-2 shadow-[0_2px_8px_rgba(99,102,241,0.25)] transition-all group font-semibold text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
        >
          <UserPlus className="h-4 w-4 text-white shrink-0 group-hover:scale-110 transition-transform" aria-hidden="true" />
          <span className="text-white font-semibold tracking-wide truncate">+ Customer</span>
        </Link>

        {SHORTCUTS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.ariaLabel}
              className={`bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 ${item.hoverBorder} hover:bg-slate-50/70 dark:hover:bg-zinc-800/70 active:scale-[0.99] px-3 sm:px-3.5 min-h-[44px] h-11 rounded-xl flex items-center justify-center gap-2 transition-all text-slate-800 dark:text-zinc-100 font-semibold text-xs sm:text-sm shadow-[0_2px_6px_rgba(15,23,42,0.03)] focus:outline-none focus:ring-2 ${item.ring} group ${"colSpan" in item ? item.colSpan : ""}`}
            >
              <Icon className={`h-4 w-4 ${item.iconColor} shrink-0 group-hover:scale-110 transition-transform`} aria-hidden="true" />
              <span className="font-semibold truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
