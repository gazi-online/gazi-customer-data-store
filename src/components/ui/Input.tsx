"use client";

import React, { forwardRef, useId } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { cn, tokens } from "@/lib/design-tokens";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  isValid?: boolean;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      isValid = false,
      leftIcon,
      rightElement,
      required,
      id,
      className,
      containerClassName,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

    const describedBy =
      [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
      undefined;

    return (
      <div className={cn("space-y-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className={cn(tokens.typography.fieldLabel, "block")}
          >
            {label}
            {required && (
              <span className="text-red-500 ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <span
              className="absolute left-3.5 text-slate-400 dark:text-zinc-500 pointer-events-none inline-flex"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={error ? "true" : undefined}
            aria-describedby={describedBy}
            className={cn(
              "w-full min-h-[44px] py-2.5 text-sm rounded-xl border transition-all",
              "bg-white dark:bg-zinc-950 text-slate-900 dark:text-zinc-100",
              "placeholder:text-slate-400 dark:placeholder:text-zinc-500",
              "focus:outline-none focus:ring-2",
              leftIcon ? "pl-10" : "px-3.5",
              rightElement || isValid ? "pr-10" : "pr-3.5",
              error
                ? "border-red-300 dark:border-red-700 focus:border-red-500 focus:ring-red-500/20"
                : isValid
                  ? "border-emerald-300 dark:border-emerald-700 focus:border-emerald-500 focus:ring-emerald-500/20"
                  : "border-slate-200 dark:border-zinc-800 focus:border-violet-500 focus:ring-violet-500/20",
              "disabled:opacity-60 disabled:cursor-not-allowed",
              className
            )}
            {...props}
          />

          {rightElement ? (
            <div className="absolute right-2.5 flex items-center">{rightElement}</div>
          ) : isValid && !error ? (
            <CheckCircle2
              className="absolute right-3.5 h-4 w-4 text-emerald-500 pointer-events-none"
              aria-hidden="true"
            />
          ) : null}
        </div>

        {error && (
          <p
            id={errorId}
            role="alert"
            className={cn(tokens.typography.errorText, "flex items-center gap-1")}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        {!error && hint && (
          <p id={hintId} className={tokens.typography.helperText}>
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
