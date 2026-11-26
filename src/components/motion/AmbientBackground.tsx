import { motion, useReducedMotion } from "framer-motion";

export function AmbientBackground() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background"
    >
      {/* Subtle architectural grid */}
      <div className="mesh-grid absolute inset-0 opacity-60 dark:opacity-100" />

      {/* Radial spotlight */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,rgba(99,102,241,0.18),transparent)] dark:bg-[radial-gradient(ellipse_80%_55%_at_50%_-10%,rgba(99,102,241,0.22),transparent)]" />

      {/* Floating blurred gradient orbs */}
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, 32, -18, 0], y: [0, -24, 18, 0], scale: [1, 1.06, 0.96, 1] }
        }
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-24 top-16 h-96 w-96 rounded-full bg-indigo-500/15 blur-[110px] dark:bg-indigo-600/20"
      />
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, -28, 22, 0], y: [0, 26, -16, 0], scale: [1, 0.95, 1.07, 1] }
        }
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-24 top-1/3 h-[28rem] w-[28rem] rounded-full bg-sky-500/12 blur-[120px] dark:bg-cyan-500/15"
      />
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : { x: [0, 18, -24, 0], y: [0, -20, 14, 0] }
        }
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-[-8rem] left-1/3 h-80 w-80 rounded-full bg-violet-500/12 blur-[110px] dark:bg-violet-600/18"
      />
    </div>
  );
}
