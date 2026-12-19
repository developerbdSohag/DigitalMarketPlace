import Link from "next/link";
import { Mail, MapPin, Github, Linkedin, Youtube } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

function XBrandIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line bg-ink text-zinc-300">
      <div className="pm-container py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Logo size="md" dark />
            <p className="max-w-xs text-sm leading-relaxed text-zinc-400">
              A curated multi-vendor marketplace for website templates, UI systems, source code,
              illustrations, and creative digital assets crafted by independent studios.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Follow PixelMart on X"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 transition-colors hover:border-white hover:text-white"
              >
                <XBrandIcon className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="PixelMart on GitHub"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 transition-colors hover:border-white hover:text-white"
              >
                <Github size={16} />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="PixelMart on LinkedIn"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 transition-colors hover:border-white hover:text-white"
              >
                <Linkedin size={16} />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="PixelMart on YouTube"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 transition-colors hover:border-white hover:text-white"
              >
                <Youtube size={16} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-heading mb-4 text-sm font-semibold text-white">Marketplace</h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link href="/explore" className="transition-colors hover:text-white">
                  Explore Products
                </Link>
              </li>
              <li>
                <Link href="/explore?sort=popular" className="transition-colors hover:text-white">
                  Trending Assets
                </Link>
              </li>
              <li>
                <Link href="/compare" className="transition-colors hover:text-white">
                  Compare Products
                </Link>
              </li>
              <li>
                <Link href="/become-a-seller" className="transition-colors hover:text-white">
                  Become a Seller
                </Link>
              </li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div>
            <h4 className="font-heading mb-4 text-sm font-semibold text-white">Company & Legal</h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link href="/about" className="transition-colors hover:text-white">
                  About PixelMart
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-white">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-white">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-heading mb-4 text-sm font-semibold text-white">Contact</h4>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <Mail size={16} className="mt-0.5 shrink-0 text-blue-400" />
                <span>hello@pixelmart.dev</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-blue-400" />
                <span>Banani, Dhaka 1213 · Remote Worldwide</span>
              </li>
            </ul>
            <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5 text-xs text-zinc-400">
              Stripe-verified checkout · Instant private downloads · 90% revenue share for creators.
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-zinc-800 pt-6 text-xs text-zinc-500 sm:flex-row">
          <p>© {new Date().getFullYear()} PixelMart Digital Marketplace. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy-policy" className="hover:text-zinc-300">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-zinc-300">
              Terms
            </Link>
            <Link href="/contact" className="hover:text-zinc-300">
              Support
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
