"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Image as ImageIcon,
  Upload,
  CheckCircle2,
  Circle,
  ArrowRight,
  AlertCircle,
  Database,
} from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { API_BASE_URL, authClient, fetchJwtToken, setStoredToken } from "@/lib/auth-client";
import { startGoogleAuthPopup } from "@/lib/google-oauth";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath, uploadImageToImgBB, validatePasswordStrength } from "@/lib/utils";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect");
  const { refreshUser } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(false);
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

  const handleGoogleSignUp = () => {
    setFormError(null);
    if (!googleReady) {
      const msg =
        "Google OAuth keys (GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET) are not added to the server yet. Please register with your Gmail & password above.";
      setFormError(msg);
      toast.info("Google Sign-Up needs OAuth keys in Vercel.");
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
            throw new Error("Could not load your Google account profile.");
          }
          toast.success(`Welcome to PixelMart, ${profile.name}!`);
          const destination =
            nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
              ? nextPath
              : getDashboardPath(profile.role);
          window.location.assign(destination);
        } catch (err: any) {
          const msg = err?.message || "Google registration could not be completed.";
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

  const hasMinLen = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const strengthScore = [hasMinLen, hasUpper, hasLower].filter(Boolean).length;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadImageToImgBB(file);
      setPhotoURL(url);
      toast.success("Profile photo uploaded!");
    } catch (err: any) {
      toast.error(err.message || "Could not upload image. Paste a direct URL instead.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      const msg = "Please enter your full name (at least 2 characters).";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    if (!email.includes("@")) {
      const msg = "Please enter a valid email address.";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      setFormError(pwErr);
      toast.error(pwErr);
      return;
    }

    const avatar =
      photoURL.trim() ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=2563EB&color=fff`;

    setLoading(true);
    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        image: avatar,
        photoURL: avatar,
      } as any);

      if (result?.error) {
        const rawMsg = result.error.message || "";
        const friendly =
          (result.error as any).code === "DB_NOT_CONFIGURED" ||
          rawMsg.toLowerCase().includes("mongodb") ||
          dbReady === false
            ? "Database is not connected yet. Add MONGODB_URI to the pixelmart-server environment variables on Vercel and redeploy."
            : rawMsg || "Registration failed. Please check your details.";
        setFormError(friendly);
        toast.error(friendly);
        return;
      }

      const token = (result?.data as any)?.token;
      if (token) setStoredToken(token);
      await fetchJwtToken();
      await refreshUser();

      await Swal.fire({
        title: "Welcome to PixelMart!",
        text: "Your Buyer account has been created successfully.",
        icon: "success",
        confirmButtonColor: "#2563EB",
        confirmButtonText: "Go to Dashboard",
      });

      if (redirectTarget && redirectTarget.startsWith("/")) {
        router.push(redirectTarget);
      } else {
        router.push("/dashboard/buyer");
      }
    } catch (err: any) {
      const friendly =
        dbReady === false
          ? "Database is not connected yet. Add MONGODB_URI in Vercel → pixelmart-server → Environment Variables and redeploy."
          : err?.message || "Registration failed. Please try again.";
      setFormError(friendly);
      toast.error(friendly);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      badge="Free Buyer Account"
      headline="Start building with curated digital assets."
      subcopy="Create your account in seconds. Every member receives the Buyer role by default and can apply to sell anytime."
    >
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-2xl font-extrabold text-ink">Create your account</h2>
          <p className="mt-1.5 text-sm text-ink-muted">
            Join PixelMart as a Buyer. You can apply to sell later.
          </p>
        </div>
        {photoURL.trim().startsWith("http") && (
          <img
            src={photoURL}
            alt="Avatar preview"
            className="h-11 w-11 shrink-0 rounded-full border-2 border-accent object-cover shadow-sm"
          />
        )}
      </div>

      {dbReady === false && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-300/70 bg-warning-soft p-3.5 text-xs leading-relaxed text-warning">
          <Database size={16} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Database Setup Pending</p>
            <p className="mt-0.5">
              Registration requires MongoDB Atlas. Set{" "}
              <code className="rounded bg-black/5 px-1 py-0.5 font-mono dark:bg-white/10">
                MONGODB_URI
              </code>{" "}
              on <strong>pixelmart-server</strong> in Vercel and redeploy.
            </p>
          </div>
        </div>
      )}

      {formError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-danger-soft p-3.5 text-xs leading-relaxed text-danger">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <p className="font-medium">{formError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Full Name *</label>
          <div className="relative">
            <User
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sohag Ahmed"
              className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-3.5 pl-10 text-sm text-ink transition-all focus:border-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/12"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Email Address *</label>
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
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Profile Photo{" "}
            <span className="font-normal text-ink-subtle">(optional URL or ImgBB upload)</span>
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <ImageIcon
                size={16}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-subtle"
              />
              <input
                type="url"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://..."
                className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-3 pl-10 text-sm text-ink transition-all focus:border-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/12"
              />
            </div>
            <label className="pm-neu-btn inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold">
              <Upload size={14} />
              <span>{uploadingPhoto ? "..." : "Upload"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoUpload}
                disabled={uploadingPhoto}
              />
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Password *</label>
          <div className="relative">
            <Lock
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-subtle"
            />
            <input
              type={showPassword ? "text" : "password"}
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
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

          {/* Strength meter bar */}
          <div className="mt-2.5 flex gap-1.5">
            {[1, 2, 3].map((step) => (
              <div
                key={step}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  strengthScore >= step
                    ? strengthScore === 3
                      ? "bg-emerald-500"
                      : strengthScore === 2
                      ? "bg-amber-400"
                      : "bg-red-400"
                    : "bg-line"
                }`}
              />
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]">
            {[
              { ok: hasMinLen, label: "6+ characters" },
              { ok: hasUpper, label: "Uppercase letter" },
              { ok: hasLower, label: "Lowercase letter" },
            ].map((req) => (
              <span
                key={req.label}
                className={`inline-flex items-center gap-1 transition-colors ${
                  req.ok ? "font-semibold text-success" : "text-ink-subtle"
                }`}
              >
                {req.ok ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                {req.label}
              </span>
            ))}
          </div>
        </div>

        <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
          Create Account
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
        onClick={handleGoogleSignUp}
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
        Already have an account?{" "}
        <Link
          href={redirectTarget ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : "/login"}
          className="font-semibold text-accent hover:underline"
        >
          Sign in here
        </Link>
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted">
          Loading registration...
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
