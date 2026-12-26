"use client";

import React, { useState, useEffect } from "react";
import {
  Camera,
  Trash2,
  BadgeCheck,
  ShieldCheck,
  Save,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { processProfileImage, validatePasswordStrength } from "@/lib/utils";

export function ProfileEditor({ isSeller = false }: { isSeller?: boolean }) {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Password management state
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [providers, setProviders] = useState<string[]>([]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  // Verification form (Optional 4)
  const [bizName, setBizName] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [verifyNotes, setVerifyNotes] = useState("");
  const [submittingVerify, setSubmittingVerify] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setPhotoURL(user.photoURL || user.image || "");
    setPhone(user.phone || "");
    setBio(user.bio || "");
    setLocation(user.location || "");
    setWebsite(user.website || "");
    setStoreName(user.storeName || "");
    setStoreDescription(user.storeDescription || "");
    setBizName(user.sellerVerification?.businessName || user.storeName || "");
    setPortfolioUrl(user.sellerVerification?.portfolioUrl || user.website || "");
    setVerifyNotes(user.sellerVerification?.notes || "");
  }, [user]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ data: { hasPassword: boolean; providers: string[] } }>("/api/v1/users/me/auth-info")
      .then((res) => {
        setHasPassword(Boolean(res.data?.hasPassword));
        setProviders(Array.isArray(res.data?.providers) ? res.data.providers : []);
      })
      .catch(() => {
        setHasPassword(true);
      });
  }, [user]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const imageUrl = await processProfileImage(file);
      setPhotoURL(imageUrl);
      await apiRequest("/api/v1/users/me", {
        method: "PATCH",
        body: JSON.stringify({ photoURL: imageUrl }),
      });
      await refreshUser();
      toast.success("Profile photo updated!");
    } catch (err: any) {
      toast.error(err.message || "Could not update profile photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = async () => {
    setUploading(true);
    try {
      setPhotoURL("");
      await apiRequest("/api/v1/users/me", {
        method: "PATCH",
        body: JSON.stringify({ photoURL: "" }),
      });
      await refreshUser();
      toast.success("Profile photo removed.");
    } catch (err: any) {
      toast.error(err.message || "Could not remove profile photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest("/api/v1/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          photoURL: photoURL.trim(),
          phone: phone.trim(),
          bio: bio.trim(),
          location: location.trim(),
          website: website.trim(),
          ...(isSeller
            ? {
                storeName: storeName.trim(),
                storeDescription: storeDescription.trim(),
              }
            : {}),
        }),
      });
      await refreshUser();
      toast.success("Profile updated successfully.");
    } catch (err: any) {
      toast.error(err.message || "Could not update profile.");
    } finally {
      setSaving(false);
    }
  };

  const hasMinLen = newPassword.length >= 6;
  const hasUpper = /[A-Z]/.test(newPassword);
  const hasLower = /[a-z]/.test(newPassword);
  const strengthScore = [hasMinLen, hasUpper, hasLower].filter(Boolean).length;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasPassword && !currentPassword) {
      toast.error("Please enter your current password.");
      return;
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      toast.error(strengthErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }
    setSavingPw(true);
    try {
      const res = await apiRequest<{ message: string; data: { hasPassword: boolean } }>(
        "/api/v1/users/me/change-password",
        {
          method: "POST",
          body: JSON.stringify({
            ...(hasPassword ? { currentPassword } : {}),
            newPassword,
          }),
        }
      );
      setHasPassword(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(res.message || "Password updated successfully.");
    } catch (err: any) {
      toast.error(err.message || "Could not update password.");
    } finally {
      setSavingPw(false);
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingVerify(true);
    try {
      await apiRequest("/api/v1/users/seller-verification", {
        method: "POST",
        body: JSON.stringify({
          businessName: bizName.trim(),
          portfolioUrl: portfolioUrl.trim(),
          notes: verifyNotes.trim(),
        }),
      });
      await refreshUser();
      toast.success("Verification request submitted!");
    } catch (err: any) {
      toast.error(err.message || "Could not submit verification.");
    } finally {
      setSubmittingVerify(false);
    }
  };

  if (!user) return null;

  const avatarSrc =
    photoURL ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=2563EB&color=fff&size=256`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {/* Profile Details Card */}
        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-2xl border border-line bg-surface p-6 sm:p-8"
        >
          {/* Avatar Upload Header (No URL input box) */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
            <div className="flex items-center gap-4">
              <div className="group relative h-20 w-20 shrink-0">
                <img
                  src={avatarSrc}
                  alt={user.name}
                  className="h-20 w-20 rounded-2xl border border-line object-cover shadow-sm"
                />
                <label
                  title="Change profile photo"
                  className="absolute -right-1.5 -bottom-1.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-surface bg-accent text-white shadow-md transition-transform hover:scale-105 hover:bg-accent-hover"
                >
                  {uploading ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Camera size={14} />
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                  />
                </label>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading text-lg font-bold text-ink">{user.name}</h2>
                  {user.sellerVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                      <BadgeCheck size={13} /> Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-muted">{user.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <Badge tone="neutral">Role: {user.role}</Badge>
                  <Badge tone={user.status === "active" ? "success" : "danger"}>
                    Status: {user.status}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label className="pm-neu-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold">
                {uploading ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
                <span>{uploading ? "Uploading..." : "Change Photo"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={handlePhotoUpload}
                  disabled={uploading}
                />
              </label>
              {photoURL && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={uploading}
                  className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-xl border border-red-200 bg-danger-soft px-3 text-xs font-semibold text-danger transition hover:opacity-90 disabled:opacity-50"
                  title="Remove profile photo"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Display Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Email (read-only)
              </label>
              <input
                disabled
                value={user.email}
                className="h-10 w-full rounded-xl border border-line bg-surface-subtle px-3.5 text-sm text-ink-muted"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1-555-0192"
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Location</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, Country"
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {isSeller && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">Store Name</label>
                <input
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">
                  Website / Portfolio
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://..."
                  className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell the community about yourself..."
              className="w-full rounded-xl border border-line-strong bg-canvas p-3.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {isSeller && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Store Description
              </label>
              <textarea
                rows={3}
                value={storeDescription}
                onChange={(e) => setStoreDescription(e.target.value)}
                className="w-full rounded-xl border border-line-strong bg-canvas p-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          )}

          <Button type="submit" loading={saving}>
            <Save size={15} /> Save Profile Changes
          </Button>
        </form>

        {/* Change / Set Password Card */}
        <form
          onSubmit={handlePasswordSubmit}
          className="space-y-4 rounded-2xl border border-line bg-surface p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <KeyRound size={17} />
              </span>
              <div>
                <h3 className="font-heading text-base font-bold text-ink">
                  {hasPassword === false ? "Set a Password" : "Change Password"}
                </h3>
                <p className="text-xs text-ink-muted">
                  {hasPassword === false
                    ? "You signed in with Google. Add a password to also sign in with email."
                    : "Keep your account secure with a strong password."}
                </p>
              </div>
            </div>
            {providers.includes("google") && (
              <Badge tone="neutral">Google Connected</Badge>
            )}
          </div>

          {hasPassword !== false && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrentPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="h-10 w-full rounded-xl border border-line-strong bg-canvas pr-10 pl-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((s) => !s)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-ink-subtle hover:text-ink"
                  aria-label="Toggle current password visibility"
                >
                  {showCurrentPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">New Password</label>
              <div className="relative">
                <input
                  type={showNewPw ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="h-10 w-full rounded-xl border border-line-strong bg-canvas pr-10 pl-3.5 text-sm text-ink focus:border-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((s) => !s)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-ink-subtle hover:text-ink"
                  aria-label="Toggle new password visibility"
                >
                  {showNewPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Confirm New Password
              </label>
              <input
                type={showNewPw ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {newPassword.length > 0 && (
            <div className="space-y-2">
              <div className="flex gap-1.5">
                {[1, 2, 3].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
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
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                {[
                  { ok: hasMinLen, label: "6+ characters" },
                  { ok: hasUpper, label: "Uppercase letter" },
                  { ok: hasLower, label: "Lowercase letter" },
                ].map((req) => (
                  <span
                    key={req.label}
                    className={`inline-flex items-center gap-1 ${
                      req.ok ? "font-semibold text-success" : "text-ink-subtle"
                    }`}
                  >
                    {req.ok ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                    {req.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          <Button type="submit" loading={savingPw} disabled={hasPassword === null}>
            <KeyRound size={15} />
            {hasPassword === false ? "Set Password" : "Update Password"}
          </Button>
        </form>
      </div>

      {/* Right info / Seller verification */}
      <div className="space-y-5 lg:col-span-4">
        <div className="rounded-2xl border border-line bg-surface p-6 text-xs leading-relaxed text-ink-muted">
          <div className="flex items-center gap-2 text-ink">
            <ShieldCheck size={16} className="text-accent" />
            <h3 className="font-heading text-sm font-bold">Account Security</h3>
          </div>
          <p className="mt-2">
            Your <strong className="text-ink">role</strong> and{" "}
            <strong className="text-ink">account status</strong> are strictly managed on the server
            and cannot be altered through profile updates.
          </p>
          <p className="mt-2">
            Profile photos are cropped and compressed automatically when uploaded — no image links
            required.
          </p>
        </div>

        {isSeller && (
          <div className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-sm font-bold text-ink">Verified Creator Badge</h3>
              <Badge
                tone={
                  user.sellerVerified
                    ? "success"
                    : user.sellerVerification?.status === "pending"
                    ? "warning"
                    : "neutral"
                }
              >
                {user.sellerVerified ? "verified" : user.sellerVerification?.status || "unverified"}
              </Badge>
            </div>
            {user.sellerVerified ? (
              <p className="mt-3 text-xs leading-relaxed text-success">
                Your store displays the Verified Creator badge across PixelMart listings and
                creator profiles.
              </p>
            ) : (
              <form onSubmit={handleVerificationSubmit} className="mt-4 space-y-3">
                <input
                  required
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  placeholder="Business or Studio Name"
                  className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <input
                  required
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="Portfolio URL (https://...)"
                  className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <textarea
                  required
                  rows={2}
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="Brief note about your published work..."
                  className="w-full rounded-lg border border-line-strong bg-canvas p-2.5 text-xs text-ink focus:border-accent focus:outline-none"
                />
                <Button type="submit" size="sm" loading={submittingVerify} className="w-full">
                  {user.sellerVerification?.status === "pending"
                    ? "Update Request"
                    : "Request Verified Badge"}
                </Button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
