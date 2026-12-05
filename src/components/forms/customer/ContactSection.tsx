"use client";

import type { FieldErrors, UseFormGetValues, UseFormRegister } from "react-hook-form";
import { CustomerFormData } from "@/types/customer";
import { Input } from "@/components/ui/Input";
import { tokens } from "@/lib/design-tokens";
import { DEFAULT_PHONE_PREFIX } from "../customerFormUpdatePolicy";

interface ContactSectionProps {
  register: UseFormRegister<CustomerFormData>;
  errors: FieldErrors<CustomerFormData>;
  touchedFields: Partial<Record<keyof CustomerFormData, boolean>>;
  getValues: UseFormGetValues<CustomerFormData>;
}

export function ContactSection({
  register,
  errors,
  touchedFields,
  getValues,
}: ContactSectionProps) {
  return (
    <section aria-labelledby="contact-details-heading">
      <h2
        id="contact-details-heading"
        className={`${tokens.typography.sectionTitle} mb-4 border-b border-slate-100 dark:border-zinc-800 pb-2`}
      >
        Contact Details
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <Input
          label="Phone Number"
          required
          {...register("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="e.g. +91-9876543210"
          className="font-mono"
          error={errors.phone?.message}
          isValid={
            !!touchedFields.phone &&
            !errors.phone &&
            !!getValues("phone")?.trim() &&
            getValues("phone")?.trim() !== DEFAULT_PHONE_PREFIX
          }
        />

        <Input
          label="WhatsApp"
          {...register("whatsapp")}
          type="tel"
          inputMode="tel"
          placeholder="e.g. +91-9876543210"
          className="font-mono"
          error={errors.whatsapp?.message}
          isValid={
            !!touchedFields.whatsapp &&
            !errors.whatsapp &&
            !!getValues("whatsapp")?.trim()
          }
        />

        <Input
          label="Email Address"
          {...register("email")}
          type="email"
          autoComplete="email"
          placeholder="e.g. rahul@example.com"
          error={errors.email?.message}
          isValid={
            !!touchedFields.email &&
            !errors.email &&
            !!getValues("email")?.trim()
          }
        />
      </div>
    </section>
  );
}
