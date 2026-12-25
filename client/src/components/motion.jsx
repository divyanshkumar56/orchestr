import { useEffect, useRef, useState } from "react";

/**
 * Scroll-triggered entrance animation (fires once when entering the viewport).
 * Respects prefers-reduced-motion via CSS media query in index.css.
 */
export function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (
      typeof window === "undefined" ||
      !("IntersectionObserver" in window) ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`reveal-block ${visible ? "reveal-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Matte carbon card with a subtle cursor-following radial sheen on hover.
 */
export function SpotlightCard({ children, className = "", bare = false }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });

  function handleMove(e) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      className={`${
        bare
          ? "relative overflow-hidden bg-carbon-900 transition-colors duration-200 hover:bg-carbon-850"
          : "glass relative overflow-hidden transition-colors duration-200 hover:border-zinc-700"
      } ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity: pos.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, rgba(245, 158, 11, 0.085), rgba(255, 255, 255, 0.025) 45%, transparent 75%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
