"use client";

import { ArrowLeft } from "lucide-react";

interface CustomerFormHeaderProps {
  isEditing: boolean;
  workflowMode: "smart_import" | "manual" | "review";
  onBack: () => void;
}

export function CustomerFormHeader({
  isEditing,
  workflowMode,
  onBack,
}: CustomerFormHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800/80 active:scale-95 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 shrink-0"
          title={workflowMode === "review" ? "Start New Customer" : "Go back"}
          aria-label={workflowMode === "review" ? "Start New Customer" : "Go back"}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50">
            {isEditing
              ? "Edit Customer"
              : workflowMode === "review"
                ? "Check Customer Details"
                : "Add New Customer"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
            {isEditing
              ? "Update customer details."
              : workflowMode === "review"
                ? "Review and correct the details, then save the customer."
                : workflowMode === "smart_import"
                  ? "Upload documents or enter customer details manually."
                  : "Fill in the customer's details."}
          </p>
        </div>
      </div>

      {!isEditing && workflowMode === "review" && (
        <div className="flex items-center self-start sm:self-auto">
          <span className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-lg">
            ✓ Check Details
          </span>
        </div>
      )}
    </div>
  );
}
