"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileEditor } from "@/components/dashboard/ProfileEditor";
import { useAuth } from "@/context/AuthContext";

export default function SellerProfileDashboardPage() {
  const { user } = useAuth();
  return (
    <DashboardShell
      role="seller"
      title="Seller Profile & Verification"
      subtitle="Update your storefront branding, bio, contact info, and request verification."
      action={
        user ? (
          <Link
            href={`/sellers/${user.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            Public Store <ExternalLink size={12} />
          </Link>
        ) : null
      }
    >
      <ProfileEditor isSeller={true} />
    </DashboardShell>
  );
}
