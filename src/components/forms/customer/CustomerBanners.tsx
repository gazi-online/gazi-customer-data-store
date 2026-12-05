"use client";

import { CheckCircle2, AlertTriangle } from "lucide-react";
import { SmartImportMetadata } from "@/components/AiSmartImportEngine";

interface CustomerBannersProps {
  workflowMode: "smart_import" | "manual" | "review";
  importMeta: SmartImportMetadata | null;
  aiDataApplied: boolean;
  duplicateWarnings: string[];
  hasFirstName: boolean;
  onChangeDocuments: () => void;
  onResetSession: () => void;
  onApplySuggestedName: () => void;
  onDismissAiBanner: () => void;
}

export function CustomerBanners({
  workflowMode,
  importMeta,
  aiDataApplied,
  duplicateWarnings,
  hasFirstName,
  onChangeDocuments,
  onResetSession,
  onApplySuggestedName,
  onDismissAiBanner,
}: CustomerBannersProps) {
  return (
    <>
      {workflowMode === "review" && (
        <div className="bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-2xs animate-in fade-in slide-in-from-top-2">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                Extracted from documents — Review and edit fields
              </p>
            </div>
            {importMeta?.sourceDocuments && importMeta.sourceDocuments.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium mr-1">
                  Source documents:
                </span>
                {importMeta.sourceDocuments.map((doc, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center text-[11px] font-medium bg-white dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-zinc-700 shadow-2xs"
                  >
                    {doc.name} {doc.side !== "Single" && `(${doc.side})`}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              id="change-documents-btn"
              onClick={onChangeDocuments}
              className="min-h-[44px] sm:min-h-[36px] text-xs font-semibold text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-blue-100 px-3.5 py-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-white dark:bg-zinc-800 hover:bg-blue-50/50 dark:hover:bg-zinc-700/50 transition-colors shadow-2xs cursor-pointer"
            >
              Change Documents
            </button>
            <button
              type="button"
              id="start-new-customer-btn"
              onClick={onResetSession}
              className="min-h-[44px] sm:min-h-[36px] text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700/50 transition-colors shadow-2xs cursor-pointer"
            >
              New Customer
            </button>
          </div>
        </div>
      )}

      {importMeta?.nameSuggestion && !hasFirstName && (
        <div className="bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl p-3.5 flex items-center justify-between text-xs">
          <div className="text-indigo-900 dark:text-indigo-200">
            Suggested Name Components:{" "}
            <span className="font-semibold">
              {importMeta.nameSuggestion.first_name}{" "}
              {importMeta.nameSuggestion.last_name}
            </span>
          </div>
          <button
            type="button"
            onClick={onApplySuggestedName}
            className="min-h-[44px] sm:min-h-0 px-2 text-indigo-700 dark:text-indigo-300 font-bold hover:underline"
          >
            Apply Suggested Name
          </button>
        </div>
      )}

      {aiDataApplied && workflowMode !== "review" && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-4 flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                AI Data Applied
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Form fields have been populated from AI extraction. Please review before saving.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissAiBanner}
            className="min-h-[44px] sm:min-h-0 px-2 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {duplicateWarnings.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 space-y-2 shadow-sm animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center space-x-2 text-amber-800 dark:text-amber-200 font-semibold text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Duplicate Warnings Found</span>
          </div>
          <ul className="list-disc list-inside text-xs text-amber-700 dark:text-amber-300 space-y-1">
            {duplicateWarnings.map((warning, idx) => (
              <li key={idx}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
