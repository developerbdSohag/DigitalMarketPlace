"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PublicShell } from "@/components/layout/PublicShell";
import { ProfileEditor } from "@/components/dashboard/ProfileEditor";
import { getDashboardPath } from "@/lib/utils";

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login?redirect=/profile");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <PublicShell>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
          <Loader2 size={26} className="animate-spin text-accent" />
          <p className="text-sm text-ink-muted">Loading profile...</p>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <section className="pm-container py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">Account</p>
            <h1 className="font-heading mt-1 text-3xl font-bold text-ink">My Profile</h1>
          </div>
          <button
            type="button"
            onClick={() => router.push(getDashboardPath(user.role))}
            className="cursor-pointer rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-accent"
          >
            Go to {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard →
          </button>
        </div>
        <ProfileEditor isSeller={user.role === "seller"} />
      </section>
    </PublicShell>
  );
}
