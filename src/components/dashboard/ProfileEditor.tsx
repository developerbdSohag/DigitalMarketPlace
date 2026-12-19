"use client";

import React, { useState, useEffect } from "react";
import { Upload, BadgeCheck, ShieldCheck, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { uploadImageToImgBB } from "@/lib/utils";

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

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageToImgBB(file);
      setPhotoURL(url);
      toast.success("Image uploaded!");
    } catch (err: any) {
      toast.error(err.message || "Upload failed. Paste a direct URL instead.");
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

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-8"
      >
        <div className="flex flex-wrap items-center gap-4 border-b border-line pb-5">
          <img
            src={
              photoURL ||
              `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=1D4ED8&color=fff`
            }
            alt={user.name}
            className="h-18 w-18 rounded-2xl border border-line object-cover"
          />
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
            <div className="mt-1.5 flex gap-2">
              <Badge tone="neutral">Role: {user.role}</Badge>
              <Badge tone={user.status === "active" ? "success" : "danger"}>
                Status: {user.status}
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Display Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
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

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Profile Image URL</label>
          <div className="flex gap-2">
            <input
              type="url"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://..."
              className="h-10 flex-1 rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
            <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle">
              <Upload size={14} /> {uploading ? "..." : "Upload"}
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1-555-0192"
              className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, Country"
              className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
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
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Website / Portfolio</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="h-10 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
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
            className="w-full rounded-xl border border-line-strong bg-canvas p-3.5 text-sm focus:border-accent focus:outline-none"
          />
        </div>

        {isSeller && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Store Description</label>
            <textarea
              rows={3}
              value={storeDescription}
              onChange={(e) => setStoreDescription(e.target.value)}
              className="w-full rounded-xl border border-line-strong bg-canvas p-3.5 text-sm focus:border-accent focus:outline-none"
            />
          </div>
        )}

        <Button type="submit" loading={saving}>
          <Save size={15} /> Save Profile Changes
        </Button>
      </form>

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
                  className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 text-xs focus:border-accent focus:outline-none"
                />
                <input
                  required
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="Portfolio URL (https://...)"
                  className="h-9 w-full rounded-lg border border-line-strong bg-canvas px-3 text-xs focus:border-accent focus:outline-none"
                />
                <textarea
                  required
                  rows={2}
                  value={verifyNotes}
                  onChange={(e) => setVerifyNotes(e.target.value)}
                  placeholder="Brief note about your published work..."
                  className="w-full rounded-lg border border-line-strong bg-canvas p-2.5 text-xs focus:border-accent focus:outline-none"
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
