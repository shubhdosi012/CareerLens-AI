import React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "indigo" | "emerald" | "amber" | "rose" | "sky" | "outline";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-slate-200/80 text-slate-800 dark:bg-white/[0.08] dark:text-slate-200 border-transparent",
  indigo: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/25",
  emerald: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25",
  amber: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25",
  rose: "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25",
  sky: "bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/25",
  outline: "bg-transparent text-muted-foreground border-border",
};

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
