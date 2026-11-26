import { motion, useReducedMotion } from "framer-motion";
import type { VoiceOrbState } from "@/types/career";

interface AudioWaveformProps {
  state: VoiceOrbState;
  level: number; // 0 to 1
  variant?: "circular" | "bars";
  barCount?: number;
}

export function AudioWaveform({
  state,
  level,
  variant = "circular",
  barCount = 32,
}: AudioWaveformProps) {
  const prefersReducedMotion = useReducedMotion();
  const clampedLevel = Math.max(0.05, Math.min(1, level));

  if (variant === "bars") {
    const count = 18;
    return (
      <div className="flex h-8 items-center justify-center gap-1" aria-hidden="true">
        {Array.from({ length: count }).map((_, idx) => {
          const factor = Math.sin((idx / count) * Math.PI) * 0.7 + 0.3;
          const activeScale =
            state === "speaking" || state === "listening"
              ? Math.max(0.2, clampedLevel * factor)
              : state === "thinking"
              ? 0.35
              : 0.16;

          return (
            <motion.span
              key={idx}
              animate={
                prefersReducedMotion
                  ? { scaleY: activeScale }
                  : {
                      scaleY:
                        state === "speaking"
                          ? [activeScale * 0.5, activeScale * 1.15, activeScale * 0.65]
                          : state === "listening"
                          ? Math.max(0.2, clampedLevel * factor * 1.2)
                          : state === "thinking"
                          ? [0.22, 0.52, 0.22]
                          : 0.18,
                    }
              }
              transition={{
                duration: state === "speaking" ? 0.55 : 0.9,
                repeat: Infinity,
                delay: idx * 0.03,
                ease: "easeInOut",
              }}
              className={`h-7 w-1 origin-center rounded-full ${
                state === "error"
                  ? "bg-rose-400"
                  : state === "speaking"
                  ? "bg-gradient-to-t from-indigo-400 to-cyan-300"
                  : "bg-gradient-to-t from-violet-400 to-sky-400"
              }`}
            />
          );
        })}
      </div>
    );
  }

  // Circular radial waveform around central AI Orb
  const radius = 118;
  return (
    <svg
      viewBox="0 0 300 300"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="50%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>
      {Array.from({ length: barCount }).map((_, idx) => {
        const angle = (idx / barCount) * Math.PI * 2 - Math.PI / 2;
        const waveMod = 0.55 + 0.45 * Math.sin(idx * 1.7);
        const baseLen =
          state === "speaking"
            ? 10 + clampedLevel * 32 * waveMod
            : state === "listening"
            ? 8 + clampedLevel * 28 * waveMod
            : state === "thinking"
            ? 10
            : 5;

        const x1 = 150 + Math.cos(angle) * radius;
        const y1 = 150 + Math.sin(angle) * radius;
        const x2 = 150 + Math.cos(angle) * (radius + baseLen);
        const y2 = 150 + Math.sin(angle) * (radius + baseLen);

        return (
          <motion.line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={state === "error" ? "#fb7185" : "url(#waveGrad)"}
            strokeWidth={3}
            strokeLinecap="round"
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    opacity: state === "idle" ? [0.25, 0.55, 0.25] : [0.55, 1, 0.55],
                  }
            }
            transition={{
              duration: state === "speaking" ? 0.6 : 1.6,
              repeat: Infinity,
              delay: idx * 0.025,
            }}
          />
        );
      })}
    </svg>
  );
}
