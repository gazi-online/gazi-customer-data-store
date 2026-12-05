import { toast as sonnerToast, type ExternalToast } from "sonner";

/**
 * Deduplicated toast helper.
 * Prevents multiple identical toasts from stacking within a short window.
 */
const recentToasts = new Map<string, number>();
const DEDUPE_WINDOW_MS = 1800;

function shouldEmit(key: string): boolean {
  const now = Date.now();
  const last = recentToasts.get(key);
  if (last && now - last < DEDUPE_WINDOW_MS) {
    return false;
  }
  recentToasts.set(key, now);

  // Opportunistic cleanup so the map never grows unbounded
  if (recentToasts.size > 40) {
    for (const [k, ts] of recentToasts.entries()) {
      if (now - ts > DEDUPE_WINDOW_MS) {
        recentToasts.delete(k);
      }
    }
  }
  return true;
}

export const notify = {
  success(message: string, options?: ExternalToast) {
    const key = `success:${message}`;
    if (!shouldEmit(key)) return;
    return sonnerToast.success(message, { id: options?.id ?? key, ...options });
  },
  error(message: string, options?: ExternalToast) {
    const key = `error:${message}`;
    if (!shouldEmit(key)) return;
    return sonnerToast.error(message, { id: options?.id ?? key, ...options });
  },
  info(message: string, options?: ExternalToast) {
    const key = `info:${message}`;
    if (!shouldEmit(key)) return;
    return sonnerToast.info(message, { id: options?.id ?? key, ...options });
  },
  warning(message: string, options?: ExternalToast) {
    const key = `warning:${message}`;
    if (!shouldEmit(key)) return;
    return sonnerToast.warning(message, { id: options?.id ?? key, ...options });
  },
  dismiss: sonnerToast.dismiss,
};
