"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/constants/store";
import { useStore } from "@/context/StoreContext";
import { authClient } from "@/lib/auth/client";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const { signIn, register, signInAsDemoAdmin, principal } = useStore();
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [liveAuth, setLiveAuth] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        setLiveAuth(Boolean(d?.capabilities?.auth));
        setGoogleEnabled(Boolean(d?.capabilities?.googleOAuth));
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      // Live Better Auth when DATABASE_URL + BETTER_AUTH_SECRET are configured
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
            toast.success("Check your email to confirm your SELAVA account.");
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
            toast.success(`Signed in to ${BRAND.name}`);
            router.push("/orders");
          }
        }
        return;
      }

      // Safe local demo fallback when auth env vars are empty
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
        toast.success(`Welcome to ${BRAND.name}, ${res.principal.name}`);
        router.push("/orders");
      } else {
        const res = signIn(email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        toast.success(`Signed in as ${res.principal.name}`);
        router.push(res.principal.role === "admin" ? "/admin" : "/orders");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-4 lg:px-8 pt-10 pb-24 max-w-[1040px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
      <div className="lg:col-span-6 flex flex-col gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
          {liveAuth
            ? "Better Auth · Live Principal Session"
            : "Identity Boundary · Local Demo Mode"}
        </p>
        <h1
          className="font-display-condensed text-fg"
          style={{ fontSize: "min(160px, 16vw)" }}
        >
          {mode === "signin" ? "SIGN IN" : "JOIN US"}
        </h1>
        <p className="text-sm text-muted leading-relaxed max-w-[44ch]">
          {liveAuth
            ? "Sessions are stored in Postgres (app_private) with email verification and rate limiting enabled."
            : "Better Auth routes (/api/auth/[...all]) are built and ready. Until DATABASE_URL and BETTER_AUTH_SECRET are added, use the demo accounts below."}
        </p>

        {!liveAuth && (
          <div className="flex flex-wrap gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => {
                const res = signIn("demo@selava-example.com", "selava-demo");
                if (res.ok) {
                  toast.success("Signed in as demo shopper");
                  router.push("/orders");
                }
              }}
              className="inline-flex h-11 items-center gap-2 rounded-pill border border-line px-4 text-xs font-semibold text-fg hover:border-fg hover:bg-card transition-colors"
            >
              <User className="h-3.5 w-3.5" /> Demo Shopper
            </button>
            <button
              type="button"
              onClick={() => {
                signInAsDemoAdmin();
                toast.success("Signed in as Studio Admin");
                router.push("/admin");
              }}
              className="inline-flex h-11 items-center gap-2 rounded-pill border border-line px-4 text-xs font-semibold text-fg hover:border-fg hover:bg-card transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Demo Studio Admin
            </button>
          </div>
        )}

        {principal && !liveAuth && (
          <p className="text-xs text-muted pt-2">
            Signed in as <span className="text-fg font-medium">{principal.email}</span> ({principal.role}).
          </p>
        )}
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
                placeholder="Aarav Mehta"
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
            <a
              href="/forgot-password"
              className="text-xs text-muted hover:text-fg underline underline-offset-4"
            >
              Forgot your password?
            </a>
          </div>
        )}

        {googleEnabled && (
          <button
            type="button"
            onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/orders" })}
            className="mt-4 w-full h-12 rounded-pill border border-line text-sm font-semibold text-fg hover:border-fg transition-colors"
          >
            Continue with Google
          </button>
        )}
      </div>
    </div>
  );
}
