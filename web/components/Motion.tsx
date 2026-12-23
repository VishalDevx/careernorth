"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls back once when the element scrolls into view. */
function useInView<T extends Element>(threshold = 0.3) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, seen };
}

/** Counts from 0 to `to` when it scrolls into view. */
export function CountUp({ to, suffix = "", duration = 1200 }: { to: number; suffix?: string; duration?: number }) {
  const { ref, seen } = useInView<HTMLSpanElement>(0.5);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (reducedMotion()) {
      setN(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, duration]);
  return (
    <span ref={ref} className="tabular">
      {n}
      {suffix}
    </span>
  );
}

/** Tilts its child in 3D toward the pointer, with a moving highlight. */
export function Tilt({ children, className = "", max = 6 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glare, setGlare] = useState({ x: 50, y: 50, o: 0 });

  function move(e: React.PointerEvent) {
    if (reducedMotion() || e.pointerType !== "mouse") return;
    const r = ref.current!.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setStyle({ transform: `perspective(1400px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(0)` });
    setGlare({ x: px * 100, y: py * 100, o: 0.18 });
  }
  function leave() {
    setStyle({ transform: "perspective(1400px) rotateX(0deg) rotateY(0deg)" });
    setGlare((g) => ({ ...g, o: 0 }));
  }

  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={leave}
      className={`relative transition-transform duration-300 ease-out will-change-transform [transform-style:preserve-3d] ${className}`}
      style={style}
    >
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-xl transition-opacity duration-300"
        style={{
          opacity: glare.o,
          background: `radial-gradient(600px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.9), transparent 40%)`,
          mixBlendMode: "soft-light",
        }}
      />
    </div>
  );
}

const STOPS = [
  { k: "01", title: "Reads you", body: "GitHub, LinkedIn PDF and your old resume become one master resume." },
  { k: "02", title: "Scouts", body: "Searches 7 job boards and 40+ career pages for your target role." },
  { k: "03", title: "Ranks", body: "Scores every posting against your resume and keeps the real fits." },
  { k: "04", title: "Writes", body: "Tailored resume, cover letter and form answers for each one." },
  { k: "05", title: "Fills", body: "One click fills the application form. You read it, you press Submit." },
];

/** The Autopilot section's route: a path that draws across five waypoints on scroll. */
export function AutopilotRoute() {
  const { ref, seen } = useInView<HTMLDivElement>(0.35);
  return (
    <div ref={ref} className="relative">
      <svg className="absolute left-0 top-[30px] hidden h-10 w-full md:block" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden>
        <path d="M0 20 H1000" stroke="currentColor" strokeOpacity="0.15" strokeWidth="2" strokeDasharray="4 8" fill="none" />
        <path
          d="M0 20 C 120 4, 180 36, 250 20 S 380 4, 500 20 S 630 36, 750 20 S 880 4, 1000 20"
          stroke="#ff5a1f"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          pathLength={1}
          style={{
            strokeDasharray: 1,
            strokeDashoffset: seen ? 0 : 1,
            transition: "stroke-dashoffset 2.4s cubic-bezier(.65,0,.35,1)",
          }}
        />
      </svg>
      <ol className="relative grid gap-8 md:grid-cols-5 md:gap-6">
        {STOPS.map((s, i) => (
          <li
            key={s.k}
            className="transition-all duration-700"
            style={{
              opacity: seen ? 1 : 0,
              transform: seen ? "none" : "translateY(14px)",
              transitionDelay: `${300 + i * 380}ms`,
            }}
          >
            <span className="relative z-10 flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-ink bg-bg font-mono text-sm font-semibold text-ink shadow-[4px_4px_0_0_var(--color-ink)]">
              {s.k}
            </span>
            <h3 className="mt-5 font-display text-[22px] leading-tight">{s.title}</h3>
            <p className="mt-2 text-[14px] leading-relaxed text-slate2">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
