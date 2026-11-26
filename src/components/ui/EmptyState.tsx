import React from "react";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card flex flex-col items-center justify-center px-6 py-12 text-center"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/25 bg-indigo-500/10 text-indigo-400">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

export function AnalysisSkeleton() {
  return (
    <div className="space-y-4">
      <div className="glass-card p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="h-36 w-36 shrink-0 animate-pulse rounded-full bg-white/[0.06]" />
          <div className="flex-1 space-y-3">
            <div className="h-5 w-48 animate-pulse rounded-lg bg-white/[0.08]" />
            <div className="h-4 w-full animate-pulse rounded-lg bg-white/[0.05]" />
            <div className="h-4 w-5/6 animate-pulse rounded-lg bg-white/[0.05]" />
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="h-12 animate-pulse rounded-xl bg-white/[0.06]" />
              <div className="h-12 animate-pulse rounded-xl bg-white/[0.06]" />
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="glass-card h-44 animate-pulse bg-white/[0.04]" />
        <div className="glass-card h-44 animate-pulse bg-white/[0.04]" />
      </div>
    </div>
  );
}
