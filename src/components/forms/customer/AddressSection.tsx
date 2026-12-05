"use client";

import { Loader2 } from "lucide-react";
import type { FieldErrors, UseFormGetValues, UseFormRegister } from "react-hook-form";
import { CustomerFormData } from "@/types/customer";
import { Input } from "@/components/ui/Input";
import { cn, tokens } from "@/lib/design-tokens";
import { ValidFieldTick } from "./ValidFieldTick";

interface PinRefData {
  state: string;
  district: string;
}

interface AddressSectionProps {
  register: UseFormRegister<CustomerFormData>;
  errors: FieldErrors<CustomerFormData>;
  touchedFields: Partial<Record<keyof CustomerFormData, boolean>>;
  getValues: UseFormGetValues<CustomerFormData>;
  pinRef: PinRefData | null;
  isManualAddressEdit: boolean;
  isPincodeLoading: boolean;
  pincodeError: string | null;
  watchedState?: string;
  watchedDistrict?: string;
  watchedPostOffice?: string;
  postOfficeOptions: string[];
  localityOptions: string[];
  onToggleManualAddress: () => void;
}

export function AddressSection({
  register,
  errors,
  touchedFields,
  getValues,
  pinRef,
  isManualAddressEdit,
  isPincodeLoading,
  pincodeError,
  watchedState,
  watchedDistrict,
  watchedPostOffice,
  postOfficeOptions,
  localityOptions,
  onToggleManualAddress,
}: AddressSectionProps) {
  const lockedByPin = !isManualAddressEdit && !!pinRef;

  return (
    <section aria-labelledby="location-details-heading">
      <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-zinc-800 pb-2">
        <h2 id="location-details-heading" className={tokens.typography.sectionTitle}>
          Location Details
        </h2>
        {pinRef && (
          <button
            type="button"
            onClick={onToggleManualAddress}
            className="min-h-[44px] sm:min-h-0 px-2 text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1"
          >
            {isManualAddressEdit ? "Lock to PIN reference" : "Edit manually"}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <div className="space-y-1.5 md:col-span-3">
          <label htmlFor="address" className={cn(tokens.typography.fieldLabel, "block")}>
            Full Address{" "}
            <span className="text-red-500" aria-hidden="true">
              *
            </span>
          </label>
          <div className="relative">
            <textarea
              id="address"
              {...register("address")}
              rows={2}
              aria-invalid={!!errors.address}
              aria-describedby={errors.address ? "address-error" : undefined}
              className={cn(
                "w-full min-h-[72px] p-3 pr-9 border rounded-xl bg-white dark:bg-zinc-950 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 transition-all",
                errors.address
                  ? "border-red-300 dark:border-red-700 focus:border-red-500 focus:ring-red-500/20"
                  : "border-slate-200 dark:border-zinc-800 focus:border-violet-500 focus:ring-violet-500/20"
              )}
              placeholder="House / Flat No., Road, Landmark, Village details"
            />
            <ValidFieldTick
              show={
                !!touchedFields.address &&
                !errors.address &&
                !!getValues("address")?.trim()
              }
              inTextarea
            />
          </div>
          {errors.address && (
            <p id="address-error" role="alert" className={tokens.typography.errorText}>
              {errors.address.message}
            </p>
          )}
        </div>

        <Input
          label="Pincode"
          {...register("pincode")}
          maxLength={6}
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="e.g. 700001"
          className="font-mono"
          error={errors.pincode?.message}
          hint={!errors.pincode && pincodeError ? pincodeError : undefined}
          rightElement={
            isPincodeLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
            ) : undefined
          }
          isValid={
            !isPincodeLoading &&
            !!touchedFields.pincode &&
            !errors.pincode &&
            !!getValues("pincode")?.trim()
          }
        />

        <div className="space-y-1.5">
          <Input
            label="State"
            {...register("state")}
            readOnly={lockedByPin}
            placeholder="e.g. West Bengal"
            className={
              lockedByPin
                ? "bg-slate-100 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 cursor-not-allowed"
                : ""
            }
          />
          {isManualAddressEdit &&
            pinRef &&
            watchedState &&
            watchedState.trim().toLowerCase() !== pinRef.state.trim().toLowerCase() && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Address differs from PIN code reference data.
              </p>
            )}
        </div>

        <div className="space-y-1.5">
          <Input
            label="District"
            {...register("district")}
            readOnly={lockedByPin}
            placeholder="e.g. Kolkata"
            className={
              lockedByPin
                ? "bg-slate-100 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-400 cursor-not-allowed"
                : ""
            }
          />
          {isManualAddressEdit &&
            pinRef &&
            watchedDistrict &&
            watchedDistrict.trim().toLowerCase() !==
              pinRef.district.trim().toLowerCase() && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Address differs from PIN code reference data.
              </p>
            )}
        </div>

        <div className="space-y-1.5">
          <label className={cn(tokens.typography.fieldLabel, "block")}>
            Post Office
          </label>
          {postOfficeOptions.length > 0 ? (
            <select
              {...register("post_office")}
              className="w-full min-h-[44px] px-3.5 py-2.5 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
            >
              <option value="">Select Post Office</option>
              {watchedPostOffice && !postOfficeOptions.includes(watchedPostOffice) && (
                <option key={watchedPostOffice} value={watchedPostOffice}>
                  {watchedPostOffice} (Current)
                </option>
              )}
              {postOfficeOptions.map((po) => (
                <option key={po} value={po}>
                  {po}
                </option>
              ))}
            </select>
          ) : (
            <Input {...register("post_office")} placeholder="e.g. G.P.O." />
          )}
        </div>

        <div className="space-y-1.5">
          {localityOptions.length > 0 ? (
            <>
              <Input
                label="City / Locality"
                {...register("city")}
                list="locality-list"
                placeholder="e.g. Kolkata"
              />
              <datalist id="locality-list">
                {localityOptions.map((loc) => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>
            </>
          ) : (
            <Input
              label="City / Locality"
              {...register("city")}
              placeholder="e.g. Kolkata"
            />
          )}
        </div>

        <Input
          label="Country"
          {...register("country")}
          readOnly
          value="India"
          className="bg-slate-100 dark:bg-zinc-800 text-slate-500 font-medium cursor-not-allowed"
        />
      </div>
    </section>
  );
}
