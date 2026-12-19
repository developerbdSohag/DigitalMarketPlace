"use client";

import React, { useState } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { CompareBar } from "./CompareBar";
import { AiFinderDrawer } from "@/components/ai/AiFinderDrawer";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar onOpenAi={() => setAiOpen(true)} />
      <main className="flex-1">{children}</main>
      <Footer />
      <CompareBar />
      <AiFinderDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
