import Link from "next/link";
import { XCircle, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";

export default function PaymentFailedPage() {
  return (
    <PublicShell>
      <section className="pm-container max-w-lg py-20">
        <div className="rounded-3xl border border-line bg-surface p-10 text-center">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-danger-soft text-danger">
            <XCircle size={36} />
          </span>
          <h1 className="font-heading mt-5 text-2xl font-bold text-ink">Payment Failed</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your payment could not be completed. No charges were finalized. You can safely retry
            from checkout or contact support if the problem persists.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/checkout"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white hover:bg-accent"
            >
              Retry Checkout <ArrowRight size={14} />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-10 items-center rounded-xl border border-line-strong px-5 text-xs font-semibold text-ink hover:bg-surface-subtle"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
