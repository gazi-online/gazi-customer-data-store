"use client";

import type { FieldErrors, UseFormGetValues, UseFormRegister } from "react-hook-form";
import { CustomerFormData } from "@/types/customer";
import { Input } from "@/components/ui/Input";
import { tokens } from "@/lib/design-tokens";

interface IdentityTaxSectionProps {
  register: UseFormRegister<CustomerFormData>;
  errors: FieldErrors<CustomerFormData>;
  touchedFields: Partial<Record<keyof CustomerFormData, boolean>>;
  getValues: UseFormGetValues<CustomerFormData>;
}

export function IdentityTaxSection({
  register,
  errors,
  touchedFields,
  getValues,
}: IdentityTaxSectionProps) {
  return (
    <section aria-labelledby="identity-tax-heading">
      <h2
        id="identity-tax-heading"
        className={`${tokens.typography.sectionTitle} mb-4 border-b border-slate-100 dark:border-zinc-800 pb-2`}
      >
        Identity &amp; Tax Details
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-6">
        <Input
          label="Aadhaar Number"
          {...register("aadhaar_number")}
          inputMode="numeric"
          placeholder="e.g. 1234 5678 9012"
          className="font-mono"
          error={errors.aadhaar_number?.message}
          isValid={
            !!touchedFields.aadhaar_number &&
            !errors.aadhaar_number &&
            !!getValues("aadhaar_number")?.trim()
          }
        />

        <Input
          label="PAN Number"
          {...register("pan_number")}
          placeholder="e.g. ABCDE1234F"
          className="uppercase font-mono"
          error={errors.pan_number?.message}
          isValid={
            !!touchedFields.pan_number &&
            !errors.pan_number &&
            !!getValues("pan_number")?.trim()
          }
        />

        <Input
          label="GST Number"
          {...register("gst_number")}
          placeholder="e.g. 22AAAAA0000A1Z5"
          className="uppercase font-mono"
          error={errors.gst_number?.message}
          isValid={
            !!touchedFields.gst_number &&
            !errors.gst_number &&
            !!getValues("gst_number")?.trim()
          }
        />

        <Input
          label="Voter ID / EPIC Number"
          {...register("voter_id_number")}
          placeholder="e.g. ABC1234567"
          className="uppercase font-mono"
          error={errors.voter_id_number?.message}
          isValid={
            !!touchedFields.voter_id_number &&
            !errors.voter_id_number &&
            !!getValues("voter_id_number")?.trim()
          }
        />
      </div>
    </section>
  );
}
