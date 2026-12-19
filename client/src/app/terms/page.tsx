import { PublicShell } from "@/components/layout/PublicShell";

export default function TermsPage() {
  return (
    <PublicShell>
      <article className="pm-container max-w-3xl py-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Legal</p>
        <h1 className="font-heading mt-2 text-3xl font-bold text-ink sm:text-4xl">
          Terms & Conditions
        </h1>
        <p className="mt-2 text-xs text-ink-subtle">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 rounded-2xl border border-line bg-surface p-8 text-sm leading-7 text-ink-muted">
          <section>
            <h2 className="font-heading text-lg font-bold text-ink">1. Account Roles & Access</h2>
            <p className="mt-2">
              Every newly registered user receives the Buyer role. Seller privileges are granted
              exclusively after an Admin reviews and approves a formal Seller application.
              Administrators may suspend accounts that violate marketplace integrity rules.
            </p>
          </section>
          <section>
            <h2 className="font-heading text-lg font-bold text-ink">2. Digital Product Licenses</h2>
            <p className="mt-2">
              Purchasing an asset grants a non-exclusive commercial license to use the product in
              your personal or client projects. Redistributing, reselling, or sub-licensing raw
              source files as standalone assets is strictly prohibited.
            </p>
          </section>
          <section>
            <h2 className="font-heading text-lg font-bold text-ink">3. Creator Commission</h2>
            <p className="mt-2">
              PixelMart retains a 10% platform commission on each verified paid sale, with 90%
              attributed to the Seller&apos;s net earnings ledger.
            </p>
          </section>
          <section>
            <h2 className="font-heading text-lg font-bold text-ink">4. Reviews & Moderation</h2>
            <p className="mt-2">
              Only verified buyers may submit product reviews, and sellers may not review their own
              listings. Administrators may remove reviews violating community guidelines with a
              documented moderation reason.
            </p>
          </section>
        </div>
      </article>
    </PublicShell>
  );
}
