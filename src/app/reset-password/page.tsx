"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/Button";

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("Reset token is missing. Request a new link from /forgot-password.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await authClient.resetPassword({ newPassword: password, token });
      if (res.error) {
        setError(res.error.message ?? "Could not reset password.");
      } else {
        toast.success("Password updated. Please sign in.");
        router.push("/login");
      }
    } catch {
      setError("Reset service unavailable right now.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-8 rounded-section border border-line-soft bg-panel p-6 sm:p-8 flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-fg">New password</span>
        <input
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          className="h-[52px] rounded-field bg-field px-4 text-sm text-fg border border-line-soft focus:border-fg focus:outline-none"
        />
      </label>
      {error && (
        <div className="rounded-field bg-err-bg border border-err-line px-4 py-3 text-xs text-err-fg">
          {error}
        </div>
      )}
      <Button type="submit" size="lg" busy={busy} className="w-full">
        Update password
      </Button>
      <Link href="/forgot-password" className="text-center text-xs text-muted hover:text-fg">
        Request a new link
      </Link>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="px-4 lg:px-8 py-16 max-w-[520px] mx-auto">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted mb-2">
        Account Security
      </p>
      <h1
        className="font-display-condensed text-fg"
        style={{ fontSize: "min(110px, 14vw)" }}
      >
        NEW PASSWORD
      </h1>
      <Suspense fallback={<div className="mt-8 text-sm text-muted">Loading…</div>}>
        <ResetForm />
      </Suspense>
    </div>
  );
}
