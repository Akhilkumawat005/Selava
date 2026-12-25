"use client";

import React, { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/Button";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });
    } catch {
      // Uniform answer to prevent email enumeration
    } finally {
      setBusy(false);
      setSent(true);
    }
  };

  return (
    <div className="px-4 lg:px-8 py-16 max-w-[520px] mx-auto">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
        Account Recovery
      </p>
      <h1
        className="font-display-condensed text-fg"
        style={{ fontSize: "min(120px, 16vw)" }}
      >
        RESET
      </h1>

      {sent ? (
        <div className="mt-8 rounded-section border border-line-soft bg-panel p-6 sm:p-8">
          <p className="text-sm text-fg leading-relaxed">
            If an account exists for <strong>{email}</strong>, a password reset link is on its way.
          </p>
          <Link href="/login" className="inline-block mt-5 text-sm font-medium text-fg underline underline-offset-4">
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 rounded-section border border-line-soft bg-panel p-6 sm:p-8 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg">Email address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-[52px] rounded-field bg-field px-4 text-sm text-fg border border-line-soft focus:border-fg focus:outline-none"
            />
          </label>
          <Button type="submit" size="lg" busy={busy} className="w-full">
            Send reset link
          </Button>
          <Link href="/login" className="text-center text-xs text-muted hover:text-fg">
            Back to sign in
          </Link>
        </form>
      )}
    </div>
  );
}
