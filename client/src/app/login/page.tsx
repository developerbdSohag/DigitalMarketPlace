"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Database,
  ShieldCheck,
  Store,
  ShoppingBag,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { API_BASE_URL, authClient, fetchJwtToken, setStoredToken } from "@/lib/auth-client";
import { startGoogleAuthPopup } from "@/lib/google-oauth";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/utils";

const DEMO_ACCOUNTS = [
  {
    key: "admin" as const,
    label: "Admin",
    email: "admin@pixelmart.dev",
    password: "Admin@12345",
    icon: ShieldCheck,
    style:
      "border-violet-300/60 bg-violet-50 text-violet-700 hover:bg-violet-600 hover:text-white dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-600 dark:hover:text-white",
  },
  {
    key: "seller" as const,
    label: "Seller",
    email: "aria@ateliergrid.dev",
    password: "Password123!",
    icon: Store,
    style:
      "border-emerald-300/60 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white",
  },
  {
    key: "buyer" as const,
    label: "Buyer",
    email: "buyer@pixelmart.dev",
    password: "Password123!",
    icon: ShoppingBag,
    style:
      "border-sky-300/60 bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-600 dark:hover:text-white",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoadingKey, setDemoLoadingKey] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState<boolean | null>(null);
  const [googleReady, setGoogleReady] = useState<boolean>(
    process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true"
  );

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/health`)
      .then((r) => r.json())
      .then((d) => {
        if (typeof d?.dbConfigured === "boolean") setDbReady(d.dbConfigured);
        if (typeof d?.googleAuthConfigured === "boolean") setGoogleReady(d.googleAuthConfigured);
      })
      .catch(() => {});
  }, []);

  const performSignIn = async (loginEmail: string, loginPassword: string) => {
    const result = await authClient.signIn.email({
      email: loginEmail.trim().toLowerCase(),
      password: loginPassword,
    });

    if (result?.error) {
      const rawMsg = result.error.message || "";
      const friendly =
        (result.error as any).code === "DB_NOT_CONFIGURED" ||
        rawMsg.toLowerCase().includes("mongodb") ||
        dbReady === false
          ? "Database is not connected yet. Add MONGODB_URI to pixelmart-server on Vercel and redeploy."
          : rawMsg || "Invalid email or password.";
      setFormError(friendly);
      toast.error(friendly);
      return;
    }

    const sessionToken = (result?.data as any)?.token;
    if (sessionToken) setStoredToken(sessionToken);
    await fetchJwtToken();

    const profile = await refreshUser();
    if (!profile) {
      const msg = "Your account could not be loaded or may be suspended.";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    toast.success(`Welcome back, ${profile.name}!`);
    if (redirectTarget && redirectTarget.startsWith("/")) {
      router.push(redirectTarget);
    } else {
      router.push(getDashboardPath(profile.role));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      const msg = "Please enter both your email and password.";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    setLoading(true);
    try {
      await performSignIn(email, password);
    } catch (err: any) {
      const friendly = err?.message || "Unable to sign in. Please try again.";
      setFormError(friendly);
      toast.error(friendly);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (acct: (typeof DEMO_ACCOUNTS)[number]) => {
    setFormError(null);
    setEmail(acct.email);
    setPassword(acct.password);
    setDemoLoadingKey(acct.key);
    try {
      await performSignIn(acct.email, acct.password);
    } catch (err: any) {
      const friendly = err?.message || "Unable to sign in to demo account.";
      setFormError(friendly);
      toast.error(friendly);
    } finally {
      setDemoLoadingKey(null);
    }
  };

  const handleGoogleSignIn = () => {
    setFormError(null);
    if (!googleReady) {
      const msg =
        "Google OAuth keys (GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET) are not added to the server yet. Please use email/password or a quick demo button below.";
      setFormError(msg);
      toast.info("Google Sign-In needs OAuth keys in Vercel.");
      return;
    }
    setGoogleLoading(true);
    startGoogleAuthPopup({
      redirectTarget,
      onSuccess: async (token, nextPath) => {
        try {
          setStoredToken(token);
          await fetchJwtToken();
          const profile = await refreshUser();
          if (!profile) {
            throw new Error("Your Google account could not be loaded or may be suspended.");
          }
          toast.success(`Welcome back, ${profile.name}!`);
          const destination =
            nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
              ? nextPath
              : getDashboardPath(profile.role);
          window.location.assign(destination);
        } catch (err: any) {
          const msg = err?.message || "Could not finalize Google sign-in.";
          setFormError(msg);
          toast.error(msg);
        } finally {
          setGoogleLoading(false);
        }
      },
      onError: (msg) => {
        setFormError(msg);
        toast.error(msg);
        setGoogleLoading(false);
      },
      onClose: () => {
        setGoogleLoading(false);
      },
    });
  };

  return (
    <AuthShell
      badge="Better Auth + JWT RBAC"
      headline="Welcome back to your digital studio."
      subcopy="Sign in to access your purchased downloads, creator store analytics, orders, and verified reviews."
    >
      <div className="mb-5">
        <h2 className="font-heading text-2xl font-extrabold text-ink">Sign in to PixelMart</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Enter your credentials or jump right in with a demo role.
        </p>
      </div>

      {/* One-Click Demo Role Access Buttons */}
      <div className="mb-5 rounded-2xl border border-line bg-canvas/80 p-3.5">
        <p className="mb-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
          Quick One-Click Access
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acct) => {
            const Icon = acct.icon;
            const busy = demoLoadingKey === acct.key;
            return (
              <button
                key={acct.key}
                type="button"
                disabled={Boolean(demoLoadingKey) || loading}
                onClick={() => handleDemoLogin(acct)}
                className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all disabled:opacity-60 ${acct.style}`}
              >
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Icon size={14} />}
                <span>{acct.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {dbReady === false && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-300/70 bg-warning-soft p-3 text-xs leading-relaxed text-warning">
          <Database size={15} className="mt-0.5 shrink-0" />
          <p>Database setup pending. Set MONGODB_URI on pixelmart-server in Vercel.</p>
        </div>
      )}

      {formError && (
        <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-danger-soft p-3 text-xs leading-relaxed text-danger">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <p className="font-medium">{formError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Email Address</label>
          <div className="relative">
            <Mail
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-3.5 pl-10 text-sm text-ink transition-all focus:border-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/12"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Password</label>
          <div className="relative">
            <Lock
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-10 pl-10 text-sm text-ink transition-all focus:border-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-ink-subtle hover:text-ink"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          loading={loading}
          disabled={Boolean(demoLoadingKey)}
          className="mt-1 w-full"
        >
          Sign In
          <ArrowRight size={15} />
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-ink-subtle">
        <div className="h-px flex-1 bg-line" />
        <span>OR</span>
        <div className="h-px flex-1 bg-line" />
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        loading={googleLoading}
        onClick={handleGoogleSignIn}
        className="w-full"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Continue with Google
      </Button>

      <p className="mt-5 text-center text-xs text-ink-muted">
        New to PixelMart?{" "}
        <Link
          href={
            redirectTarget ? `/register?redirect=${encodeURIComponent(redirectTarget)}` : "/register"
          }
          className="font-semibold text-accent hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0b1120] text-sm text-slate-300">
          Loading sign in...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
