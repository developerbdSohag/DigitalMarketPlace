"use client";

import React, { useState, Suspense } from "react";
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
  Check,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { authClient, fetchJwtToken, setStoredToken } from "@/lib/auth-client";
import { useAuth } from "@/context/AuthContext";
import { uploadImageToImgBB, validatePasswordStrength } from "@/lib/utils";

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

  const hasMinLen = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadImageToImgBB(file);
      setPhotoURL(url);
      toast.success("Profile photo uploaded!");
    } catch (err: any) {
      toast.error(err.message || "Could not upload image. You can paste a direct URL instead.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }
    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      toast.error(pwErr);
      return;
    }

    const avatar =
      photoURL.trim() ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(name.trim())}&background=1D4ED8&color=fff`;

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
        toast.error(result.error.message || "Registration failed.");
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
        confirmButtonColor: "#1D4ED8",
        confirmButtonText: "Continue",
      });

      if (redirectTarget && redirectTarget.startsWith("/")) {
        router.push(redirectTarget);
      } else {
        router.push("/dashboard/buyer");
      }
    } catch (err: any) {
      toast.error(err?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between bg-ink p-12 text-white lg:col-span-5 lg:flex">
        <Logo size="lg" dark />
        <div className="space-y-5">
          <h1 className="font-heading text-3xl font-bold leading-tight">
            Build faster with curated digital assets from independent creators.
          </h1>
          <ul className="space-y-3 text-sm text-zinc-300">
            {[
              "Instant downloads after Stripe-verified checkout",
              "Save wishlists and compare up to 3 products side by side",
              "Apply to become a Seller anytime from your account",
              "Every new account starts safely with the Buyer role",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/25 text-blue-300">
                  <Check size={12} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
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
            <h2 className="font-heading text-2xl font-bold text-ink">Create your account</h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Join PixelMart as a Buyer. You can apply to sell later.
            </p>
          </div>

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
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aria Chen"
                  className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-3.5 pl-10 text-sm text-ink focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/10"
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-3.5 pl-10 text-sm text-ink focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Profile Photo (URL or ImgBB upload)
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
                    className="h-11 w-full rounded-xl border border-line-strong bg-canvas pr-3 pl-10 text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <label className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle">
                  <Upload size={14} />
                  {uploadingPhoto ? "..." : "Upload"}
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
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

              <div className="mt-2.5 flex flex-wrap gap-3 text-[11px]">
                <span className={hasMinLen ? "font-semibold text-success" : "text-ink-subtle"}>
                  ✓ 6+ chars
                </span>
                <span className={hasUpper ? "font-semibold text-success" : "text-ink-subtle"}>
                  ✓ Uppercase letter
                </span>
                <span className={hasLower ? "font-semibold text-success" : "text-ink-subtle"}>
                  ✓ Lowercase letter
                </span>
              </div>
            </div>

            <Button type="submit" size="lg" loading={loading} className="w-full">
              Create Account
              <ArrowRight size={15} />
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-ink-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-accent hover:underline">
              Sign in here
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
