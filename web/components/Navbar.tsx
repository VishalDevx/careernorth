"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { ArrowRight, LogOut, Menu, X } from "lucide-react";
import Logo from "@/components/Logo";

const LINKS = [
  { label: "How it works", href: "#how" },
  { label: "Autopilot", href: "#autopilot" },
  { label: "Companies", href: "#companies" },
  { label: "Questions", href: "#faq" },
];

export default function Navbar({ signedIn, userName }: { signedIn: boolean; userName?: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const initial = (userName?.trim()[0] ?? "U").toUpperCase();

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        scrolled ? "border-line bg-bg/85 backdrop-blur-md" : "border-transparent bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" aria-label="CareerNorth home" className="transition-opacity hover:opacity-80">
          <Logo />
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-2 text-[13.5px] text-slate2 transition-colors hover:bg-ink/[0.04] hover:text-ink"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {signedIn ? (
            <>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex items-center gap-1.5 rounded-md px-3 py-2 text-[13.5px] text-slate2 transition-colors hover:text-ink"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
              <Link href="/app" className="btn-primary group">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-sun">{initial}</span>
                Dashboard
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary group">
                Sign up free
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </>
          )}
        </div>

        <button
          className="flex h-9 w-9 items-center justify-center rounded-md text-ink md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-line bg-bg px-6 pb-5 pt-2 md:hidden">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-2.5 text-sm text-slate2">
              {l.label}
            </a>
          ))}
          {signedIn ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => signOut({ callbackUrl: "/" })} className="btn-ghost w-full">
                Sign out
              </button>
              <Link href="/app" className="btn-primary w-full">
                Dashboard
              </Link>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/login" className="btn-ghost w-full">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary w-full">
                Sign up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
