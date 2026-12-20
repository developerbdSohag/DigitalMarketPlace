"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { authClient, fetchJwtToken, setStoredToken } from "@/lib/auth-client";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/utils";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Please enter both your email and password.");
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result?.error) {
        toast.error(result.error.message || "Invalid email or password.");
        return;
      }

      // Persist bearer token & upgrade to EdDSA JWT if available
      const sessionToken = (result?.data as any)?.token;
      if (sessionToken) setStoredToken(sessionToken);
      await fetchJwtToken();

      const profile = await refreshUser();
      if (!profile) {
        toast.error("Your account could not be loaded or may be suspended.");
        return;
      }

      toast.success(`Welcome back, ${profile.name}!`);
      if (redirectTarget && redirectTarget.startsWith("/")) {
        router.push(redirectTarget);
      } else {
        router.push(getDashboardPath(profile.role));
      }
    } catch (err: any) {
      toast.error(err?.message || "Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      const callbackURL =
        typeof window !== "undefined"
          ? `${window.location.origin}${redirectTarget && redirectTarget.startsWith("/") ? redirectTarget : "/profile"}`
          : "/profile";
      await authClient.signIn.social({
        provider: "google",
        callbackURL,
      });
    } catch (err: any) {
      toast.error(err?.message || "Google sign-in is not available right now.");
      setGoogleLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between bg-ink p-12 text-white lg:col-span-5 lg:flex">
        <Logo size="lg" dark />
        <div className="space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-medium text-blue-300">
            <ShieldCheck size={14} /> Better Auth + JWT RBAC
          </span>
          <h1 className="font-heading text-3xl font-bold leading-tight">
            Sign in to access your curated downloads, store analytics, and orders.
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400">
            PixelMart secures every session with MongoDB-backed Better Auth and role-verified
            access across Buyer, Seller, and Admin dashboards.
          </p>
        </div>
        <p className="text-xs text-zinc-500">
          © {new Date().getFullYear()} PixelMart Digital Marketplace
        </p>
      </div>

      {/* Right Form */}
      <div className="relative flex flex-col items-center justify-center bg-canvas px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="absolute top-5 right-5">
          <ThemeToggle />
        </div>
        <div className="mb-8 lg:hidden">
          <Logo size="md" />
        </div>

        <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 shadow-[0_12px_36px_-18px_rgba(15,23,42,0.12)]">
          <div className="mb-6">
            <h2 className="font-heading text-2xl font-bold text-ink">Sign in to PixelMart</h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Enter your credentials to continue to your workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-3.5 pl-10 text-sm text-ink focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/10"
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-10 pl-10 text-sm text-ink focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/10"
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

            <Button type="submit" size="lg" loading={loading} className="w-full">
              Sign In
              <ArrowRight size={15} />
            </Button>
          </form>

          {googleEnabled && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-ink-subtle">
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
                <svg className="h-4 w-4" viewBox="0 0 24 24">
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
            </>
          )}

          <p className="mt-6 text-center text-xs text-ink-muted">
            New to PixelMart?{" "}
            <Link
              href={
                redirectTarget
                  ? `/register?redirect=${encodeURIComponent(redirectTarget)}`
                  : "/register"
              }
              className="font-semibold text-accent hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>

        <Link href="/" className="mt-6 text-xs font-medium text-ink-muted hover:text-ink">
          ← Back to Marketplace Home
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading sign in...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
