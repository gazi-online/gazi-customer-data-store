"use client";

import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { CustomerFormData } from "@/types/customer";
import { Button } from "@/components/ui/Button";
import { cn, tokens } from "@/lib/design-tokens";

interface SystemStatusSectionProps {
  register: UseFormRegister<CustomerFormData>;
  errors: FieldErrors<CustomerFormData>;
  isEditing: boolean;
  isLoading: boolean;
  workflowMode: "smart_import" | "manual" | "review";
  onCancel: () => void;
}

export function SystemStatusSection({
  register,
  errors,
  isEditing,
  isLoading,
  workflowMode,
  onCancel,
}: SystemStatusSectionProps) {
  const submitLabel = isEditing
    ? "Save Changes"
    : workflowMode === "review"
      ? "Save Customer"
      : "Add Customer";

  return (
    <>
      <section aria-labelledby="system-status-heading">
        <h2
          id="system-status-heading"
          className={`${tokens.typography.sectionTitle} mb-4 border-b border-slate-100 dark:border-zinc-800 pb-2`}
        >
          System Status
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <label
              htmlFor="customer-status"
              className={cn(tokens.typography.fieldLabel, "block")}
            >
              Customer Status
            </label>
            <select
              id="customer-status"
              {...register("status")}
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
            >
              <option value="lead">Lead</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            {errors.status && (
              <p className={tokens.typography.errorText}>{errors.status.message}</p>
            )}
          </div>
        </div>
      </section>

      <div className="pt-6 mt-6 flex justify-end gap-3 border-t border-slate-200 dark:border-zinc-800">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isLoading}>
          {submitLabel}
        </Button>
      </div>
    </>
  );
}
