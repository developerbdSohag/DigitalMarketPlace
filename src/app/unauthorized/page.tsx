import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";

export default function UnauthorizedPage() {
  return (
    <PublicShell>
      <section className="pm-container max-w-lg py-24 text-center">
        <div className="rounded-3xl border border-line bg-surface p-10">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-danger-soft text-danger">
            <ShieldAlert size={34} />
          </span>
          <h1 className="font-heading mt-5 text-2xl font-bold text-ink">Access Restricted</h1>
          <p className="mt-2 text-sm text-ink-muted">
            You do not have permission to view this page with your current role. Please switch to
            an authorized account or return home.
          </p>
          <div className="mt-7 flex justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
            >
              <ArrowLeft size={14} /> Return Home
            </Link>
            <Link
              href="/login"
              className="inline-flex h-10 items-center rounded-xl border border-line-strong px-5 text-xs font-semibold text-ink hover:bg-surface-subtle"
            >
              Switch Account
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
