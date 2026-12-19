"use client";

import Link from "next/link";
import { GitCompare, X, ArrowRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useCompare } from "@/context/CompareContext";

export function CompareBar() {
  const { items, removeCompare, clearCompare } = useCompare();

  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2"
        >
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-700 bg-ink px-4 py-3 text-white shadow-2xl">
            <div className="flex items-center gap-3 overflow-x-auto">
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-blue-300">
                <GitCompare size={15} />
                Compare ({items.length}/3)
              </span>
              <div className="flex items-center gap-2">
                {items.map((item) => {
                  const id = item.id || item._id || "";
                  return (
                    <div
                      key={id}
                      className="flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-800 px-2 py-1 text-xs"
                    >
                      <span className="max-w-[100px] truncate">{item.name}</span>
                      <button
                        type="button"
                        onClick={() => removeCompare(id)}
                        className="cursor-pointer text-zinc-400 hover:text-white"
                        aria-label={`Remove ${item.name}`}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={clearCompare}
                className="cursor-pointer text-xs text-zinc-400 hover:text-white"
              >
                Clear
              </button>
              <Link
                href="/compare"
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-accent px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
              >
                Compare
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
