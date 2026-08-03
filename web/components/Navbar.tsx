"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowRight, Sparkles } from "lucide-react";
import { LogoMark } from "@/components/Logo";

const LINKS = [
  { label: "Features", href: "#features", id: "features" },
  { label: "How it works", href: "#how", id: "how" },
  { label: "Dashboard", href: "/app", id: null },
];

export default function Navbar({ signedIn }: { signedIn: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? Math.min(100, (window.scrollY / h) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const targets = LINKS.filter((l) => l.id).map((l) => l.id) as string[];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-38% 0px -52% 0px" },
    );
    for (const id of targets) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Announcement bar */}
      <div className="relative overflow-hidden bg-gradient-to-r from-pulse to-north">
        <div className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        <p className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-6 py-2 text-center text-xs font-medium text-white">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          New: live search across 12 platforms — find roles that actually fit you
        </p>
      </div>

      {/* Main nav */}
      <header
        className={`sticky top-0 z-50 transition-shadow duration-300 ${
          scrolled
            ? "glass-strong shadow-[0_8px_32px_rgba(16,24,40,0.08)]"
            : "bg-card/70 backdrop-blur-xl"
        }`}
      >
        {/* scroll progress */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] bg-transparent">
          <div
            className="h-full rounded-r-full bg-gradient-to-r from-pulse to-north"
            style={{ width: `${progress}%` }}
          />
        </div>

        <nav className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          {/* Logo */}
          <Link href="/" className="group flex items-center gap-2.5">
            <LogoMark size={36} />
            <span className="font-display text-lg font-semibold tracking-tight">
              Career<span className="text-gradient">North</span>
            </span>
          </Link>

          {/* Centered pill links */}
          <div className="hidden items-center gap-1 rounded-full border border-line bg-bg2/70 p-1 lg:flex">
            {LINKS.map((l) => {
              const isActive = l.id !== null && active === l.id;
              return (
                <Link
                  key={l.label}
                  href={l.href}
                  className={`relative rounded-full px-4 py-1.5 text-sm transition-all duration-300 ${
                    isActive
                      ? "bg-card font-medium text-pulse shadow-[0_2px_10px_rgba(37,99,235,0.18)]"
                      : "text-slate2 hover:text-ink"
                  }`}
                >
                  {l.label}
                  {isActive && (
                    <span className="absolute inset-x-4 -bottom-px h-px bg-gradient-to-r from-transparent via-pulse to-transparent" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2.5">
            {signedIn ? (
              <Link
                href="/app"
                className="hidden items-center gap-2 rounded-lg bg-gradient-to-r from-pulse to-north px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(37,99,235,0.3)] transition-transform hover:-translate-y-0.5 sm:inline-flex"
              >
                Open dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden rounded-lg px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:text-pulse sm:inline-flex"
                >
                  Sign in
                </Link>
                <a
                  href="#drop"
                  className="hidden items-center gap-2 rounded-lg bg-gradient-to-r from-pulse to-north px-4 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(37,99,235,0.3)] transition-transform hover:-translate-y-0.5 sm:inline-flex"
                >
                  Score my resume <ArrowRight className="h-4 w-4" />
                </a>
              </>
            )}

            {/* Mobile: compact CTA + hamburger */}
            <Link
              href={signedIn ? "/app" : "#drop"}
              className="rounded-lg bg-gradient-to-r from-pulse to-north px-3 py-2 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(37,99,235,0.3)] sm:hidden"
            >
              {signedIn ? "Dashboard" : "Score"}
            </Link>
            <button
              onClick={() => setOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:border-pulse/40 hover:text-pulse lg:hidden"
              aria-label="Toggle menu"
            >
              {open ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </nav>

        {/* Mobile menu */}
        <div
          className={`grid overflow-hidden transition-[grid-template-rows] duration-300 lg:hidden ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="min-h-0">
            <div className="mx-4 mb-4 space-y-1 rounded-2xl border border-line bg-card p-2 shadow-[var(--shadow-card)]">
              {LINKS.map((l) => (
                <Link
                  key={l.label}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm text-slate2 transition-colors hover:bg-pulse/5 hover:text-pulse"
                >
                  {l.label}
                  <ArrowRight className="h-3.5 w-3.5 text-faint" />
                </Link>
              ))}
              {!signedIn && (
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="mt-1 flex items-center justify-center rounded-xl bg-gradient-to-r from-pulse to-north px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
