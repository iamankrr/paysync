import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Scroll-reveal that can never leave content invisible:
 *  - content is visible by default (SSR / no JS / no IntersectionObserver / reduced motion)
 *  - only after mount, and only if the element is still below the fold, it is "armed" (hidden)
 *  - it is revealed at 10% visibility, or by a safety timer
 */
export default function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return; // already in view

    setArmed(true);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }),
      { threshold: 0.1 }
    );
    io.observe(el);
    const t = window.setTimeout(() => setShown(true), 4000); // safety net
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, []);

  const hidden = armed && !shown;
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${hidden ? "translate-y-8 opacity-0" : "translate-y-0 opacity-100"} ${className}`}
    >
      {children}
    </div>
  );
}
