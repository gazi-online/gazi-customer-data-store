"use client";

import React, { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Smartphone,
  KeyRound,
  Loader2,
  Trash2,
  Plus,
} from "lucide-react";
import {
  getMfaStatusAction,
  startMfaEnrollmentAction,
  verifyMfaEnrollmentAction,
  cancelMfaEnrollmentAction,
  unenrollOwnMfaFactorAction,
} from "@/app/(dashboard)/settings/security/mfa/actions";
import type { MfaFactorSummary } from "@/lib/auth/mfa";
import { notify as toast } from "@/lib/toast";

type ViewState =
  | "LOADING"
  | "ALREADY_ENABLED"
  | "READY_TO_ENROLL"
  | "ENROLLING"
  | "SUCCESS";

export function MfaEnrollmentView() {
  const router = useRouter();
  const [viewState, setViewState] = useState<ViewState>("LOADING");

  // Transient enrollment data (held ONLY in memory during this active session)
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCodeSvg, setQrCodeSvg] = useState<string | null>(null);
  const [manualSecret, setManualSecret] = useState<string | null>(null);

  // Form & UI states
  const [totpCode, setTotpCode] = useState("");
  const [showManualKey, setShowManualKey] = useState(false);
  const [hasCopiedSecret, setHasCopiedSecret] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Transitions for double-submit protection
  const [isStartingEnrollment, startEnrollTransition] = useTransition();
  const [isVerifying, startVerifyTransition] = useTransition();
  const [isCancelling, startCancelTransition] = useTransition();
  const [isRemoving, startRemoveTransition] = useTransition();

  // Multi-factor and AAL2 state
  const [verifiedFactors, setVerifiedFactors] = useState<MfaFactorSummary[]>([]);
  const [isAal2, setIsAal2] = useState<boolean>(false);
  const [factorToRemove, setFactorToRemove] = useState<string | null>(null);

  // Load initial MFA status
  useEffect(() => {
    let isMounted = true;

    async function checkStatus() {
      try {
        const res = await getMfaStatusAction();
        if (!isMounted) return;

        if (res.hasVerifiedFactor) {
          setVerifiedFactors(res.verifiedFactors || []);
          setIsAal2(res.isAal2 || false);
          setViewState("ALREADY_ENABLED");
        } else {
          setVerifiedFactors([]);
          setIsAal2(false);
          setViewState("READY_TO_ENROLL");
        }
      } catch {
        if (!isMounted) return;
        setErrorMessage("Failed to load security status. Please refresh the page.");
        setViewState("READY_TO_ENROLL");
      }
    }

    checkStatus();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRemoveFactor = (id: string) => {
    setErrorMessage(null);
    startRemoveTransition(async () => {
      try {
        const res = await unenrollOwnMfaFactorAction(id);
        if (res.success) {
          toast.success("Authenticator factor removed successfully.");
          const status = await getMfaStatusAction();
          if (status.hasVerifiedFactor) {
            setVerifiedFactors(status.verifiedFactors || []);
            setIsAal2(status.isAal2 || false);
            setViewState("ALREADY_ENABLED");
          } else {
            setVerifiedFactors([]);
            setIsAal2(false);
            setViewState("READY_TO_ENROLL");
          }
          setFactorToRemove(null);
        } else {
          setErrorMessage(res.error || "Failed to remove factor.");
        }
      } catch {
        setErrorMessage("An unexpected error occurred while removing factor.");
      }
    });
  };

  // Handle explicit start enrollment click
  const handleStartEnrollment = () => {
    setErrorMessage(null);
    startEnrollTransition(async () => {
      try {
        const res = await startMfaEnrollmentAction();
        if (res.alreadyVerified) {
          setViewState("ALREADY_ENABLED");
          return;
        }

        if (res.success && res.factorId && res.totp) {
          setFactorId(res.factorId);
          setQrCodeSvg(res.totp.qrCodeSvg);
          setManualSecret(res.totp.secret);
          setTotpCode("");
          setShowManualKey(false);
          setViewState("ENROLLING");
        } else {
          setErrorMessage(res.error || "Unable to start setup. Please try again.");
        }
      } catch {
        setErrorMessage("An unexpected error occurred while starting setup.");
      }
    });
  };

  // Handle code change with strictly 6-digit numeric filtering
  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const sanitized = rawVal.replace(/\D/g, "").slice(0, 6);
    setTotpCode(sanitized);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  // Handle verification submit
  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!factorId || totpCode.length !== 6) return;

    setErrorMessage(null);
    startVerifyTransition(async () => {
      try {
        const res = await verifyMfaEnrollmentAction(factorId, totpCode);
        if (res.success) {
          setViewState("SUCCESS");
          // Clear transient secrets from state immediately
          setManualSecret(null);
          setQrCodeSvg(null);
          toast.success("Two-step verification enabled successfully!");
        } else {
          setErrorMessage(
            res.error ||
              "The code is incorrect or expired. Try the latest code from your authenticator app."
          );
        }
      } catch {
        setErrorMessage("Verification failed. Please try again.");
      }
    });
  };

  // Handle cancel setup
  const handleCancelEnrollment = () => {
    if (!factorId) {
      setViewState("READY_TO_ENROLL");
      return;
    }

    startCancelTransition(async () => {
      try {
        await cancelMfaEnrollmentAction(factorId);
      } finally {
        setFactorId(null);
        setQrCodeSvg(null);
        setManualSecret(null);
        setTotpCode("");
        setErrorMessage(null);
        setViewState("READY_TO_ENROLL");
      }
    });
  };

  // Copy manual key to clipboard
  const handleCopySecret = async () => {
    if (!manualSecret) return;
    try {
      await navigator.clipboard.writeText(manualSecret);
      setHasCopiedSecret(true);
      setTimeout(() => setHasCopiedSecret(false), 2500);
      toast.info("Setup key copied to clipboard");
    } catch {
      toast.error("Could not copy key. Please select and copy manually.");
    }
  };

  // Safe SVG rendering via Data URI (using img tag, zero HTML injection)
  const getQrDataUri = (svgStr: string) => {
    if (svgStr.startsWith("data:image/svg+xml")) {
      return svgStr;
    }
    return `data:image/svg+xml;utf-8,${encodeURIComponent(svgStr)}`;
  };

  return (
    <div className="p-3.5 sm:p-6 md:p-8 space-y-6 max-w-3xl mx-auto w-full">
      {/* Breadcrumb / Back button */}
      <div className="flex items-center gap-2">
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 transition-colors py-1 px-2 -ml-2 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Settings</span>
        </Link>
      </div>

      {/* Page Header */}
      <div className="border-b border-slate-200/80 dark:border-zinc-800 pb-5">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-violet-50 dark:bg-violet-950/60 border border-violet-100 dark:border-violet-900/50 flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0 shadow-xs">
            <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
              Two-Step Verification
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
              Protect your GCDS account with an authenticator app.
            </p>
          </div>
        </div>
      </div>

      {/* 1. LOADING STATE */}
      {viewState === "LOADING" && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-8 shadow-xs flex flex-col items-center justify-center space-y-3 min-h-[260px]">
          <Loader2 className="h-7 w-7 text-violet-600 dark:text-violet-400 animate-spin" />
          <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-zinc-400">
            Checking verification status...
          </p>
        </div>
      )}

      {/* 2. ALREADY ENABLED STATE */}
      {viewState === "ALREADY_ENABLED" && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 p-5 sm:p-7 shadow-xs space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100">
                  Two-Step Verification is Enabled
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  Active
                </span>
                {isAal2 ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    AAL2 Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
                    AAL1 (Standard)
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                Your authenticator app is configured and ready for two-step verification.
              </p>
            </div>
          </div>

          {/* Enrolled Factors List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
              Enrolled Authenticators ({verifiedFactors.length})
            </h3>
            {verifiedFactors.map((factor, idx) => (
              <div
                key={factor.id}
                className="bg-slate-50 dark:bg-zinc-950 rounded-xl p-4 border border-slate-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-violet-100/70 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                    <Smartphone className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                      {factor.friendlyName || (idx === 0 ? "Primary Authenticator" : "Backup Authenticator")}
                    </div>
                    <div className="text-[11px] text-slate-400 dark:text-zinc-500">
                      Enrolled: {factor.createdAt ? new Date(factor.createdAt).toLocaleDateString("en-IN") : "Active"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {factorToRemove === factor.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isRemoving}
                        onClick={() => handleRemoveFactor(factor.id)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                      >
                        {isRemoving ? "Removing..." : "Confirm Remove"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFactorToRemove(null)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (!isAal2) {
                          setErrorMessage("Removing an active factor requires an AAL2 session. Please log in with your authenticator code first.");
                          return;
                        }
                        setFactorToRemove(factor.id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {errorMessage && (
            <div
              aria-live="polite"
              className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Action buttons: Backup authenticator and back */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 border-t border-slate-100 dark:border-zinc-800">
            {verifiedFactors.length < 2 && (
              <button
                type="button"
                onClick={handleStartEnrollment}
                disabled={isStartingEnrollment}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] sm:min-h-[38px] bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-colors shadow-xs"
              >
                {isStartingEnrollment ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                <span>Add Backup Authenticator</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => router.push("/settings")}
              className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] sm:min-h-[38px] bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-xl transition-colors"
            >
              Back to Settings
            </button>
          </div>
        </div>
      )}

      {/* 3. READY TO ENROLL STATE */}
      {viewState === "READY_TO_ENROLL" && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-7 shadow-xs space-y-6">
          <div className="space-y-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100">
              Set Up an Authenticator App
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
              When two-step verification is enabled, you can use a 6-digit security code generated by your authenticator app to protect your account.
            </p>
          </div>

          {/* Simple step-by-step guidance */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-slate-50/80 dark:bg-zinc-950 rounded-xl p-4 border border-slate-100 dark:border-zinc-800 space-y-1.5">
              <div className="text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-100/60 dark:bg-violet-950/60 w-6 h-6 rounded-full flex items-center justify-center mb-2">
                1
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-100">Open App</h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                Open Google Authenticator, Microsoft Authenticator, 1Password, or Authy on your phone.
              </p>
            </div>

            <div className="bg-slate-50/80 dark:bg-zinc-950 rounded-xl p-4 border border-slate-100 dark:border-zinc-800 space-y-1.5">
              <div className="text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-100/60 dark:bg-violet-950/60 w-6 h-6 rounded-full flex items-center justify-center mb-2">
                2
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-100">Scan QR Code</h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                Use your authenticator app to scan the QR code displayed on the next screen.
              </p>
            </div>

            <div className="bg-slate-50/80 dark:bg-zinc-950 rounded-xl p-4 border border-slate-100 dark:border-zinc-800 space-y-1.5">
              <div className="text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-100/60 dark:bg-violet-950/60 w-6 h-6 rounded-full flex items-center justify-center mb-2">
                3
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-100">Enter Code</h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                Enter the 6-digit code shown in your app to confirm setup and activate protection.
              </p>
            </div>
          </div>

          {errorMessage && (
            <div
              aria-live="polite"
              className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleStartEnrollment}
              disabled={isStartingEnrollment}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] sm:min-h-[40px] bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors"
            >
              {isStartingEnrollment ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Preparing Setup...</span>
                </>
              ) : (
                <>
                  <Smartphone className="h-4 w-4" />
                  <span>Set Up Authenticator</span>
                </>
              )}
            </button>
            <Link
              href="/settings"
              className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] sm:min-h-[40px] text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 transition-colors"
            >
              Cancel
            </Link>
          </div>
        </div>
      )}

      {/* 4. ENROLLING / QR DISPLAY STATE */}
      {viewState === "ENROLLING" && qrCodeSvg && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-7 shadow-xs space-y-6">
          <div className="border-b border-slate-100 dark:border-zinc-800 pb-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100">
              Scan the QR Code
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-0.5">
              Open your authenticator app and point your phone camera at this QR code.
            </p>
          </div>

          {/* Centered high-contrast QR display */}
          <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-slate-50/60 dark:bg-zinc-950 rounded-2xl border border-slate-100 dark:border-zinc-800">
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/80 shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getQrDataUri(qrCodeSvg)}
                alt="Two-step verification QR code"
                width={220}
                height={220}
                className="w-44 h-44 sm:w-52 sm:h-52 object-contain mx-auto"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-3 text-center">
              Works with Google Authenticator, Microsoft Authenticator, 1Password, or Authy.
            </p>
          </div>

          {/* Collapsible Manual Setup Key Fallback */}
          {manualSecret && (
            <div className="border border-slate-200/80 dark:border-zinc-800 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowManualKey(!showManualKey)}
                className="w-full flex items-center justify-between p-3.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 bg-slate-50/60 dark:bg-zinc-950 hover:bg-slate-100/80 dark:hover:bg-zinc-800/80 transition-colors text-left"
              >
                <span className="flex items-center gap-2">
                  <KeyRound className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
                  <span>Can&apos;t scan the QR code? Use manual setup key</span>
                </span>
                {showManualKey ? (
                  <ChevronUp className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                )}
              </button>

              {showManualKey && (
                <div className="p-4 bg-white dark:bg-zinc-900 border-t border-slate-100 dark:border-zinc-800 space-y-3">
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    If you cannot scan the code, enter this key manually into your authenticator app:
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-lg font-mono text-xs text-slate-800 dark:text-zinc-200 tracking-wider break-all select-all">
                      {manualSecret}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopySecret}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 text-xs font-semibold rounded-lg transition-colors shrink-0"
                    >
                      {hasCopiedSecret ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-700 dark:text-emerald-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Key</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-[11px] flex items-start gap-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      Keep this key private. Never share it with anyone.
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Verification Code Form */}
          <form onSubmit={handleVerifySubmit} className="space-y-4 pt-2 border-t border-slate-100 dark:border-zinc-800">
            <div className="space-y-1.5">
              <label
                htmlFor="totp-code-input"
                className="block text-xs font-bold text-slate-900 dark:text-zinc-100"
              >
                Enter the 6-Digit Code from Your Authenticator App
              </label>
              <input
                id="totp-code-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                value={totpCode}
                onChange={handleCodeChange}
                placeholder="000000"
                className="w-full max-w-xs px-4 py-3 bg-white dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 rounded-xl text-center text-xl sm:text-2xl font-mono tracking-[0.3em] font-bold text-slate-900 dark:text-zinc-100 placeholder:text-slate-300 dark:placeholder:text-zinc-700 focus:outline-hidden focus:ring-2 focus:ring-violet-600 focus:border-violet-600 transition-all shadow-xs"
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Codes refresh every 30 seconds in your app.
              </p>
            </div>

            {errorMessage && (
              <div
                aria-live="polite"
                className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="submit"
                disabled={totpCode.length !== 6 || isVerifying || isCancelling}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] sm:min-h-[40px] bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Verify and Enable</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCancelEnrollment}
                disabled={isCancelling || isVerifying}
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] sm:min-h-[40px] text-xs font-semibold text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 transition-colors disabled:opacity-50"
              >
                {isCancelling ? "Cancelling..." : "Cancel"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5. SUCCESS STATE */}
      {viewState === "SUCCESS" && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/50 p-6 sm:p-8 shadow-xs space-y-5 text-center">
          <div className="w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mx-auto shadow-xs">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100">
              Two-Step Verification is Enabled
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
              Your authenticator app is configured and ready for two-step verification.
            </p>
          </div>

          <div className="pt-3">
            <button
              type="button"
              onClick={() => router.push("/settings")}
              className="inline-flex items-center justify-center px-6 py-2.5 min-h-[44px] sm:min-h-[40px] bg-slate-900 dark:bg-zinc-100 hover:bg-slate-800 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
