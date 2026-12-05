"use client";

import { CheckCircle2 } from "lucide-react";

interface ValidFieldTickProps {
  show?: boolean;
  inTextarea?: boolean;
  rightOffset?: string;
}

export function ValidFieldTick({
  show,
  inTextarea = false,
  rightOffset,
}: ValidFieldTickProps) {
  if (!show) return null;
  const posClass = inTextarea
    ? "top-3 right-3"
    : rightOffset
      ? `top-1/2 -translate-y-1/2 ${rightOffset}`
      : "top-1/2 -translate-y-1/2 right-3";
  return (
    <CheckCircle2
      className={`h-4 w-4 text-emerald-500 pointer-events-none absolute ${posClass} transition-opacity duration-150`}
      aria-hidden="true"
    />
  );
}
