import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(iso);
}

export function getScoreAccent(score: number): {
  stroke: string;
  text: string;
  badge: string;
  label: string;
} {
  if (score >= 80) {
    return {
      stroke: "#34d399",
      text: "text-emerald-400",
      badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      label: "Strong Fit",
    };
  }
  if (score >= 62) {
    return {
      stroke: "#38bdf8",
      text: "text-sky-400",
      badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
      label: "Good Foundation",
    };
  }
  return {
    stroke: "#fbbf24",
    text: "text-amber-400",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    label: "Needs Refinement",
  };
}
