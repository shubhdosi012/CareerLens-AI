import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  showTagline = false,
}: {
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-blue-500 to-violet-500 text-white shadow-[0_8px_24px_-6px_rgba(99,102,241,0.65)]">
        <Sparkles className="h-4.5 w-4.5" />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080B16] bg-cyan-400" />
      </div>
      <div className="flex flex-col leading-none">
        <span className="font-display text-base font-bold tracking-tight text-foreground">
          CareerLens <span className="gradient-text">AI</span>
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[10px] font-medium tracking-wide text-muted-foreground">
            Your AI-Powered Career Companion
          </span>
        )}
      </div>
    </div>
  );
}
