/**
 * GCDS Design System Tokens & Class Utilities
 * Standardized scale for colors, spacing, radius, touch targets, and typography.
 */

export type ClassValue = string | number | boolean | null | undefined;

/**
 * Safely joins conditional class names without dynamic string interpolation.
 */
export function cn(...inputs: ClassValue[]): string {
  return inputs
    .filter((v): v is string | number => typeof v === "string" || typeof v === "number")
    .map((v) => String(v).trim())
    .filter(Boolean)
    .join(" ");
}

export const tokens = {
  colors: {
    primary: "violet-600",
    primaryHover: "violet-700",
    surfaceLight: "bg-white",
    surfaceDark: "dark:bg-zinc-900",
    surfaceMutedLight: "bg-slate-50",
    surfaceMutedDark: "dark:bg-zinc-950",
    borderLight: "border-slate-200",
    borderDark: "dark:border-zinc-800",
    textPrimary: "text-slate-900 dark:text-zinc-100",
    textSecondary: "text-slate-600 dark:text-zinc-300",
    textMuted: "text-slate-500 dark:text-zinc-400",
  },
  spacing: {
    xs: "4px",
    sm: "8px",
    md: "16px",
    lg: "24px",
    xl: "32px",
  },
  radius: {
    sm: "rounded-lg",
    md: "rounded-xl",
    lg: "rounded-2xl",
    pill: "rounded-full",
  },
  touchTarget: "min-h-[44px] min-w-[44px]",
  touchInput: "min-h-[44px]",
  transitions: {
    fast: "transition-colors duration-150",
    normal: "transition-all duration-200",
  },
  typography: {
    pageTitle: "text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-zinc-100",
    sectionTitle: "text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-zinc-100",
    cardLabel: "text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400",
    fieldLabel: "text-xs sm:text-sm font-semibold text-slate-700 dark:text-zinc-300",
    helperText: "text-xs text-slate-500 dark:text-zinc-400",
    errorText: "text-xs font-medium text-red-600 dark:text-red-400",
  },
  breakpoints: {
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1280px",
  },
} as const;
