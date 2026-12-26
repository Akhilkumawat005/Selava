"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BRAND } from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, register, principal } = useStore();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [liveAuth, setLiveAuth] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        setLiveAuth(Boolean(d?.capabilities?.auth));
        setGoogleEnabled(Boolean(d?.capabilities?.googleOAuth));
      })
      .catch(() => {})
      .finally(() => setAuthReady(true));
  }, []);

  // Redirect cleanly to Account Hub if already signed in
  useEffect(() => {
    if (principal && authReady) {
      router.replace("/orders");
    }
  }, [principal, authReady, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      if (liveAuth) {
        if (mode === "register") {
          const res = await authClient.signUp.email({
            name: name.trim(),
            email: email.trim(),
            password,
          });
          if (res.error) {
            setError(res.error.message ?? "Could not create account.");
          } else {
            toast.success("Confirmation email sent. Check your inbox to activate your account.");
            setMode("signin");
          }
        } else {
          const res = await authClient.signIn.email({
            email: email.trim(),
            password,
          });
          if (res.error) {
            setError(res.error.message ?? "Incorrect email or password.");
          } else {
            toast.success(`Welcome back to ${BRAND.name}.`);
            router.push("/");
          }
        }
        return;
      }

      if (mode === "register") {
        if (name.trim().length < 2) {
          setError("Enter your full name.");
          return;
        }
        if (password.length < 6) {
          setError("Password must be at least 6 characters.");
          return;
        }
        const res = register(name, email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        toast.success(`Welcome to ${BRAND.name}, ${res.principal.name}.`);
        router.push("/");
      } else {
        const res = signIn(email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        toast.success(`Welcome back, ${res.principal.name}.`);
        router.push("/");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-4 lg:px-8 pt-10 pb-24 max-w-[1040px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
      <div className="lg:col-span-6 flex flex-col gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
          {BRAND.name} Account
        </p>
        <h1
          className="font-display-condensed text-fg"
          style={{ fontSize: "min(160px, 16vw)" }}
        >
          {mode === "signin" ? "SIGN IN" : "JOIN US"}
        </h1>
        <p className="text-[15px] text-muted leading-relaxed max-w-[42ch]">
          {mode === "signin"
            ? "Access your saved shirts, track active orders, and check out faster with your personal profile."
            : "Create your account for order tracking, saved wardrobe shortlists, and early access to new cloth runs."}
        </p>
      </div>

      <div className="lg:col-span-6 rounded-section border border-line-soft bg-panel p-6 sm:p-9">
        <div className="inline-flex rounded-pill border border-line-soft p-1 mb-6 w-full">
          {(["signin", "register"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={cn(
                "flex-1 h-10 rounded-pill text-sm font-semibold transition-colors",
                mode === m ? "bg-fg text-bg" : "text-fg hover:bg-card"
              )}
            >
              {m === "signin" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {mode === "register" && (
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-fg">Full name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="h-[52px] rounded-field bg-field px-4 text-sm text-fg border border-line-soft focus:border-fg focus:outline-none focus:ring-4 focus:ring-ring"
              />
            </label>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-[52px] rounded-field bg-field px-4 text-sm text-fg border border-line-soft focus:border-fg focus:outline-none focus:ring-4 focus:ring-ring"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg">Password</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-[52px] rounded-field bg-field px-4 text-sm text-fg border border-line-soft focus:border-fg focus:outline-none focus:ring-4 focus:ring-ring"
            />
          </label>

          {error && (
            <div className="rounded-field bg-err-bg border border-err-line px-4 py-3 text-xs text-err-fg">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" busy={busy} className="w-full mt-2">
            {mode === "signin" ? "Sign in" : "Create account"}
          </Button>
        </form>

        {mode === "signin" && (
          <div className="mt-4 text-center">
            <Link
              href="/forgot-password"
              className="text-xs text-muted hover:text-fg underline underline-offset-4"
            >
              Forgot your password?
            </Link>
          </div>
        )}

        {googleEnabled && (
          <button
            type="button"
            onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/" })}
            className="mt-4 w-full h-12 rounded-pill border border-line text-sm font-semibold text-fg hover:border-fg transition-colors"
          >
            Continue with Google
          </button>
        )}
      </div>
    </div>
  );
}
