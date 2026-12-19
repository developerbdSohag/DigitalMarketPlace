import Link from "next/link";
import { ShieldCheck, Layers, Sparkles, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";

export default function AboutPage() {
  return (
    <PublicShell>
      <section className="border-b border-line bg-surface">
        <div className="pm-container py-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            About PixelMart
          </p>
          <h1 className="font-heading mt-2 max-w-2xl text-3xl font-bold text-ink sm:text-5xl">
            Built for independent creators and fast-moving product teams.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            PixelMart is a multi-vendor digital marketplace designed around clarity, trust, and
            fair creator economics. Every template, UI kit, code starter, illustration pack, and
            handbook goes through human review before reaching buyers.
          </p>
        </div>
      </section>

      <section className="pm-container py-16">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Layers,
              title: "Curated Quality Bar",
              desc: "We prioritize well-documented, cleanly structured digital assets that drop seamlessly into real production workflows.",
            },
            {
              icon: ShieldCheck,
              title: "Security by Default",
              desc: "Stripe-verified payments, role-based access control, blocked-account protection, and private licensed file delivery.",
            },
            {
              icon: Sparkles,
              title: "AI-Assisted Discovery",
              desc: "Natural-language recommendations help buyers locate the exact template, format, and budget fit in seconds.",
            },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="rounded-2xl border border-line bg-surface p-7">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Icon size={20} />
                </span>
                <h2 className="font-heading mt-5 text-lg font-bold text-ink">{c.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{c.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="font-heading text-2xl font-bold">Ready to explore or publish?</h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Join designers and engineers shipping faster with PixelMart.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/explore"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-5 text-xs font-semibold text-white hover:bg-blue-600"
            >
              Explore Assets <ArrowRight size={14} />
            </Link>
            <Link
              href="/become-a-seller"
              className="inline-flex h-10 items-center rounded-xl border border-zinc-700 px-5 text-xs font-semibold text-white hover:border-white"
            >
              Become a Seller
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
