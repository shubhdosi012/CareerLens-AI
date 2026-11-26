import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

type CursorVariant = "default" | "pointer" | "card" | "text";

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>("default");
  const [isPressed, setIsPressed] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { damping: 28, stiffness: 320, mass: 0.45 });
  const ringY = useSpring(mouseY, { damping: 28, stiffness: 320, mass: 0.45 });

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateAvailability = () => {
      const active = finePointer.matches && !reducedMotion.matches;
      setEnabled(active);
      document.body.classList.toggle("custom-cursor-active", active);
    };

    updateAvailability();
    finePointer.addEventListener("change", updateAvailability);
    reducedMotion.addEventListener("change", updateAvailability);

    return () => {
      document.body.classList.remove("custom-cursor-active");
      finePointer.removeEventListener("change", updateAvailability);
      reducedMotion.removeEventListener("change", updateAvailability);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (target.closest("button, a, [role='button'], [data-cursor='pointer']")) {
        setVariant("pointer");
      } else if (target.closest("input, textarea, select")) {
        setVariant("text");
      } else if (target.closest("[data-cursor='card'], .glass-card")) {
        setVariant("card");
      } else {
        setVariant("default");
      }
    };

    const handleLeave = () => setVisible(false);
    const handleDown = () => setIsPressed(true);
    const handleUp = () => setIsPressed(false);

    window.addEventListener("mousemove", handleMove, { passive: true });
    document.addEventListener("mouseleave", handleLeave);
    window.addEventListener("mousedown", handleDown);
    window.addEventListener("mouseup", handleUp);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled || !visible) return null;

  const ringSize =
    variant === "pointer"
      ? 44
      : variant === "card"
      ? 38
      : variant === "text"
      ? 24
      : 32;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]">
      {/* Trailing Ring */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          width: ringSize,
          height: ringSize,
          scale: isPressed ? 0.85 : 1,
          borderColor:
            variant === "pointer"
              ? "rgba(129, 140, 248, 0.85)"
              : variant === "card"
              ? "rgba(56, 189, 248, 0.55)"
              : "rgba(165, 180, 252, 0.45)",
          backgroundColor:
            variant === "pointer"
              ? "rgba(99, 102, 241, 0.12)"
              : "rgba(99, 102, 241, 0.02)",
        }}
        transition={{ duration: 0.16, ease: "easeOut" }}
        className="fixed left-0 top-0 rounded-full border backdrop-blur-[1px]"
      />
      {/* Glowing Center Dot */}
      <motion.div
        style={{
          x: mouseX,
          y: mouseY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          scale: variant === "pointer" ? 1.4 : isPressed ? 0.7 : 1,
          opacity: variant === "text" ? 0.4 : 1,
        }}
        transition={{ duration: 0.12 }}
        className="fixed left-0 top-0 h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_12px_rgba(129,140,248,0.9)]"
      />
    </div>
  );
}
