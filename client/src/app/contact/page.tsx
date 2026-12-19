"use client";

import React, { useState } from "react";
import { Mail, MapPin, Clock, Send } from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/layout/PublicShell";
import { Button } from "@/components/ui/Button";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setTimeout(() => {
      setSending(false);
      toast.success("Message received! Our support team will reply within 1 business day.");
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    }, 500);
  };

  return (
    <PublicShell>
      <section className="pm-container py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
              Get in Touch
            </p>
            <h1 className="font-heading mt-2 text-3xl font-bold text-ink sm:text-4xl">
              Contact Support
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Have a question about licensing, a Stripe payment receipt, or your seller
              application? Reach out and our team will respond promptly.
            </p>

            <div className="mt-8 space-y-4">
              {[
                { icon: Mail, label: "Email", value: "hello@pixelmart.dev" },
                { icon: MapPin, label: "Office", value: "Banani, Dhaka 1213, Bangladesh" },
                { icon: Clock, label: "Hours", value: "Sun – Thu · 9:00 AM – 6:00 PM BST" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-3.5 rounded-2xl border border-line bg-surface p-4"
                  >
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <Icon size={16} />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-ink-subtle">{item.label}</p>
                      <p className="text-sm font-medium text-ink">{item.value}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-2xl border border-line bg-surface p-6 sm:p-8"
            >
              <h2 className="font-heading text-xl font-bold text-ink">Send us a message</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink">Your Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">Subject</label>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Order inquiry, seller onboarding, bug report..."
                  className="h-11 w-full rounded-xl border border-line-strong bg-canvas px-3.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">Message</label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full rounded-xl border border-line-strong bg-canvas p-3.5 text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <Button type="submit" size="lg" loading={sending}>
                <Send size={15} /> Send Message
              </Button>
            </form>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
