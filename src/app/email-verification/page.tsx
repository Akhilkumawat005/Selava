"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, AlertCircle } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";

function VerificationContent() {
  const params = useSearchParams();
  const error = params.get("error");

  return (
    <div className="px-4 lg:px-8 py-20 max-w-[680px] mx-auto text-center">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-pill bg-fg text-bg mb-6">
        {error ? <AlertCircle className="h-6 w-6" /> : <Check className="h-6 w-6" />}
      </div>
      <h1
        className="font-display-condensed text-fg"
        style={{ fontSize: "min(130px, 14vw)" }}
      >
        {error ? "LINK EXPIRED" : "EMAIL VERIFIED"}
      </h1>
      <p className="mt-4 text-sm text-muted leading-relaxed">
        {error
          ? "This verification link has expired or was already used. Sign in again to request a fresh confirmation email."
          : "Your email address is confirmed. Sign in with your email and password to access your bag, wishlist, and order history."}
      </p>
      <Link href="/login" className={buttonClasses({ variant: "primary", className: "mt-8" })}>
        Go to sign in
      </Link>
    </div>
  );
}

export default function EmailVerificationPage() {
  return (
    <Suspense fallback={<div className="px-8 py-20 text-center text-sm text-muted">Loading…</div>}>
      <VerificationContent />
    </Suspense>
  );
}
