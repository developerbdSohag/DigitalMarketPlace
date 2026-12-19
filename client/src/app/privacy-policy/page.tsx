import { PublicShell } from "@/components/layout/PublicShell";

export default function PrivacyPolicyPage() {
  return (
    <PublicShell>
      <article className="pm-container max-w-3xl py-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Legal</p>
        <h1 className="font-heading mt-2 text-3xl font-bold text-ink sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-ink-subtle">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 rounded-2xl border border-line bg-surface p-8 text-sm leading-7 text-ink-muted">
          <section>
            <h2 className="font-heading text-lg font-bold text-ink">1. Information We Collect</h2>
            <p className="mt-2">
              When you register on PixelMart, we collect your name, email address, optional profile
              image, and authentication records managed via Better Auth. For sellers and buyers, we
              also store order histories, reviews, and seller application details.
            </p>
          </section>
          <section>
            <h2 className="font-heading text-lg font-bold text-ink">2. Payments & Security</h2>
            <p className="mt-2">
              All card payments are processed directly by Stripe. PixelMart never stores raw card
              numbers, CVVs, or sensitive banking credentials on our servers. We store only
              non-sensitive validation records such as Transaction ID, amount, and status.
            </p>
          </section>
          <section>
            <h2 className="font-heading text-lg font-bold text-ink">3. Private Digital Assets</h2>
            <p className="mt-2">
              Creator files are stored behind authenticated server endpoints and are accessible
              only to verified buyers holding a paid order, the owning seller, or authorized
              administrators.
            </p>
          </section>
          <section>
            <h2 className="font-heading text-lg font-bold text-ink">4. Contact</h2>
            <p className="mt-2">
              If you have privacy or data-deletion requests, contact us at{" "}
              <strong className="text-ink">hello@pixelmart.dev</strong>.
            </p>
          </section>
        </div>
      </article>
    </PublicShell>
  );
}
