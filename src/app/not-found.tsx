import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";

export default function NotFoundPage() {
  return (
    <PublicShell>
      <section className="pm-container flex flex-col items-center justify-center py-24 text-center">
        <span className="font-mono text-7xl font-bold text-line-strong sm:text-8xl">404</span>
        <h1 className="font-heading mt-4 text-3xl font-bold text-ink">Page not found</h1>
        <p className="mt-2 max-w-md text-sm text-ink-muted">
          The page or digital asset you are looking for might have been moved, archived, or never
          existed.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
          >
            <Home size={14} /> Back Home
          </Link>
          <Link
            href="/explore"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-line-strong bg-surface px-5 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <Compass size={14} /> Explore Catalog
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
