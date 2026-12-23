"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import Logo, { LogoMark } from "@/components/Logo";
import {
  Check,
  Loader2,
  ArrowRight,
  KeyRound,
  UserPlus,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { passwordProblem, passwordStrength } from "@/lib/password-rules";
import Terrain3D from "@/components/Terrain3D";

function GoogleIcon() {
  return (
    <svg className="h-4.5 w-4.5" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.1H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.6 39.6 16.3 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 43.6 34.3 43.6 24c0-1.3-.1-2.6-.4-3.9z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" />
    </svg>
  );
}

const inputCls =
  "w-full rounded-lg border border-line2 bg-card px-3.5 py-2.5 text-sm outline-none placeholder:text-faint focus:border-pulse focus:ring-2 focus:ring-pulse/15";

interface FormProps {
  configured: { google: boolean; github: boolean; linkedin: boolean };
  dbConfigured: boolean;
  dbSetupAllowed: boolean;
  demoAvailable: boolean;
  initialAuthMode?: "signin" | "signup";
}

const STRENGTH = [
  { label: "Too weak", cls: "bg-cyber" },
  { label: "Weak", cls: "bg-cyber" },
  { label: "Fair", cls: "bg-amber-500" },
  { label: "Good", cls: "bg-emerald-600" },
  { label: "Strong", cls: "bg-emerald-600" },
];

function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: "current-password" | "new-password";
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        maxLength={128}
        className={`${inputCls} pr-11`}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-faint hover:text-ink"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function LoginForm({ configured, dbConfigured, dbSetupAllowed, demoAvailable, initialAuthMode = "signin" }: FormProps) {
  const router = useRouter();
  const params = useSearchParams();
  // Only allow same-site paths, never "//evil.com" or "https://…" (open redirect).
  const rawNext = params.get("next") ?? "/app";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/app";

  // Without a database, password accounts can't work — start on the demo tab.
  const [mode, setMode] = useState<"password" | "demo">(dbConfigured || !demoAvailable ? "password" : "demo");
  const [authMode, setAuthModeState] = useState<"signin" | "signup">(initialAuthMode);
  // Keep the address bar in step (/login ↔ /signup) so the page can be linked and refreshed.
  function setAuthMode(m: "signin" | "signup") {
    setAuthModeState(m);
    setError(null);
    const qs = params.toString();
    router.replace(`${m === "signup" ? "/signup" : "/login"}${qs ? `?${qs}` : ""}`, { scroll: false });
  }

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [email, setEmail] = useState("");

  const [busy, setBusy] = useState<"google" | "github" | "linkedin" | "password" | "demo" | "db" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dbUrl, setDbUrl] = useState("");
  const [dbMessage, setDbMessage] = useState<string | null>(null);

  async function oauth(provider: "google" | "github" | "linkedin") {
    setBusy(provider);
    setError(null);
    try {
      await signIn(provider, { callbackUrl: next });
    } catch {
      setError("Could not start sign-in. Please try again.");
      setBusy(null);
    }
  }

  async function signInWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy("password");
    setError(null);
    try {
      const res = await signIn("credentials", {
        identifier,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError("Invalid username or password. After several failed tries, sign-in pauses for 15 minutes.");
        setBusy(null);
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Could not sign in. Please try again.");
      setBusy(null);
    }
  }

  async function createAccount(e: React.FormEvent) {
    e.preventDefault();
    const weak = passwordProblem(regPassword, { username: regUsername, email: regEmail });
    if (weak) {
      setError(weak);
      return;
    }
    setBusy("password");
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          username: regUsername,
          email: regEmail,
          password: regPassword,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not create account.");
        setBusy(null);
        return;
      }
      const sign = await signIn("credentials", {
        identifier: regUsername,
        password: regPassword,
        redirect: false,
      });
      if (sign?.error) {
        setError("Account created. Sign in with your username and password.");
        setBusy(null);
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Could not create account. Please try again.");
      setBusy(null);
    }
  }

  async function connectDb() {
    setBusy("db");
    setError(null);
    setDbMessage(null);
    try {
      const res = await fetch("/api/db/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: dbUrl }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setDbMessage(data.error ?? "Could not connect. Please try again.");
        setBusy(null);
        return;
      }
      setDbMessage(data.message ?? "Database connected.");
      setBusy(null);
      router.refresh();
    } catch {
      setDbMessage("Could not connect. Please try again.");
      setBusy(null);
    }
  }

  async function demo() {
    setBusy("demo");
    setError(null);
    try {
      const res = await signIn("demo", {
        email,
        redirect: false,
      });
      if (res?.error) {
        setError("Enter a valid email address to use the demo account.");
        setBusy(null);
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Could not sign in. Please try again.");
      setBusy(null);
    }
  }

  const hasAny = configured.google || configured.github || configured.linkedin;

  const tabCls = (active: boolean) =>
    `flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
      active ? "bg-card text-pulse shadow-sm" : "text-faint hover:text-ink"
    }`;

  const subTabCls = (active: boolean) =>
    `relative -mb-px border-b-2 pb-2.5 text-sm transition-colors ${
      active ? "border-sun font-semibold text-ink" : "border-transparent text-faint hover:text-ink"
    }`;

  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-north p-12 text-white lg:flex">
        <Link href="/" className="inline-flex items-center gap-2" aria-label="CareerNorth home">
          <Logo size={30} tone="light" />
        </Link>

        <div>
          <p className="relative max-w-md font-display text-[44px] font-bold leading-[1.02] tracking-[-0.045em]">
            Fewer, better applications. <span className="text-sun">Each one made for the job.</span>
          </p>
          <ul className="relative mt-8 max-w-sm space-y-3 text-[14.5px] text-white/75">
            {[
              "Resume scored the way an ATS reads it",
              "Jobs from boards and company career pages",
              "Tailored resume, cover letter and form answers",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-sun" /> {t}
              </li>
            ))}
          </ul>
        </div>

        <Terrain3D tone="dark" className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%]" />
        <p className="relative font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/40">
          Your route · resume → matches → applications → offer
        </p>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[400px]">
          <Link href="/" className="mb-10 inline-flex lg:hidden" aria-label="CareerNorth home">
            <LogoMark size={32} />
          </Link>

          <h1 className="font-serif text-[34px] leading-tight">
            {authMode === "signup" && mode === "password" ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-2 text-sm text-slate2">
            {mode === "demo"
              ? "Try everything with a demo account. Your data stays in this browser."
              : authMode === "signup"
                ? "Free forever. Your resume builds itself in about a minute."
                : "Log in to pick up where you left off."}
          </p>

          <div>
            {hasAny && (
              <>
                <div className="mt-6 space-y-2.5">
                  {configured.google && (
                    <button
                      onClick={() => oauth("google")}
                      disabled={busy !== null}
                      className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-line2 bg-card px-4 py-2.5 text-sm font-medium text-ink transition-all hover:border-pulse/40 hover:shadow-sm disabled:opacity-50"
                    >
                      {busy === "google" ? (
                        <Loader2 className="h-4.5 w-4.5 animate-spin text-pulse" />
                      ) : (
                        <GoogleIcon />
                      )}
                      Continue with Google
                    </button>
                  )}
                  {configured.github && (
                    <button
                      onClick={() => oauth("github")}
                      disabled={busy !== null}
                      className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-line2 bg-card px-4 py-2.5 text-sm font-medium text-ink transition-all hover:border-pulse/40 hover:shadow-sm disabled:opacity-50"
                    >
                      {busy === "github" ? (
                        <Loader2 className="h-4.5 w-4.5 animate-spin text-pulse" />
                      ) : (
                        <GitHubIcon />
                      )}
                      Continue with GitHub
                    </button>
                  )}
                  {configured.linkedin && (
                    <button
                      onClick={() => oauth("linkedin")}
                      disabled={busy !== null}
                      className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-line2 bg-card px-4 py-2.5 text-sm font-medium text-ink transition-all hover:border-pulse/40 hover:shadow-sm disabled:opacity-50"
                    >
                      {busy === "linkedin" ? (
                        <Loader2 className="h-4.5 w-4.5 animate-spin text-pulse" />
                      ) : (
                        <LinkedInIcon />
                      )}
                      Continue with LinkedIn
                    </button>
                  )}
                </div>

                <div className="my-6 flex items-center gap-3 text-xs text-faint">
                  <span className="h-px flex-1 bg-line" />
                  or
                  <span className="h-px flex-1 bg-line" />
                </div>
              </>
            )}

            {!hasAny && dbSetupAllowed && (
              <div className="mt-6 rounded-lg border border-line bg-bg2 px-4 py-3 text-xs leading-relaxed text-slate2">
                Developer note: social sign-in is off. Add{" "}
                <code className="rounded bg-bg2 px-1 font-mono text-[11px] text-north">
                  AUTH_LINKEDIN_ID
                </code>{" "}
                / <code className="rounded bg-bg2 px-1 font-mono text-[11px] text-north">AUTH_GITHUB_ID</code> to{" "}
                <code className="rounded bg-bg2 px-1 font-mono text-[11px] text-north">web/.env</code> to
                enable social sign-in.
              </div>
            )}

            {/* Method tabs (only when the demo account is available) */}
            {demoAvailable && (
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-line bg-bg2 p-1">
              <button onClick={() => { setMode("password"); setError(null); }} className={tabCls(mode === "password")}>
                <KeyRound className="h-3.5 w-3.5" /> Username &amp; password
              </button>
              <button onClick={() => { setMode("demo"); setError(null); }} className={tabCls(mode === "demo")}>
                Demo account
              </button>
            </div>
            )}

            {mode === "password" && (
              <div>
                <div className="mt-6 grid grid-cols-2 border-b border-line" role="tablist">
                  <button role="tab" aria-selected={authMode === "signin"} onClick={() => setAuthMode("signin")} className={subTabCls(authMode === "signin")}>
                    Log in
                  </button>
                  <button role="tab" aria-selected={authMode === "signup"} onClick={() => setAuthMode("signup")} className={subTabCls(authMode === "signup")}>
                    Sign up
                  </button>
                </div>

                {!dbConfigured && !dbSetupAllowed && (
                  <div className="mt-4 rounded-lg border border-north/25 bg-north/5 p-3 text-[11px] leading-relaxed text-slate2">
                    Username &amp; password accounts need a database, and this server doesn&apos;t have one
                    configured (set <code className="font-mono">DATABASE_URL</code>). Use the demo account or a
                    social sign-in for now.
                  </div>
                )}

                {!dbConfigured && dbSetupAllowed && (
                  <div className="mt-4 rounded-lg border border-north/25 bg-north/5 p-3">
                    <p className="text-xs font-medium text-ink">Connect your database</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate2">
                      Username &amp; password accounts are stored in your Postgres database. Paste your
                      connection string to set it up here. No terminal needed.
                    </p>
                    <input
                      type="text"
                      value={dbUrl}
                      onChange={(e) => setDbUrl(e.target.value)}
                      placeholder="postgresql://user:pass@host:5432/db"
                      className="mt-2 w-full rounded-md border border-line bg-card px-2.5 py-2 font-mono text-[11px] outline-none placeholder:text-faint focus:border-pulse/50"
                    />
                    <button
                      onClick={connectDb}
                      disabled={busy !== null || !dbUrl.trim()}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-pulse px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                    >
                      {busy === "db" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <KeyRound className="h-3.5 w-3.5" />
                      )}
                      {busy === "db" ? "Setting up…" : "Connect & set up"}
                    </button>
                    {dbMessage && (
                      <p className="mt-2 break-words text-[11px] leading-relaxed text-slate2">{dbMessage}</p>
                    )}
                  </div>
                )}

                {authMode === "signin" ? (
                  <form onSubmit={signInWithPassword} className="mt-4 space-y-3">
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="Username or email"
                      autoComplete="username"
                      required
                      maxLength={254}
                      className={inputCls}
                    />
                    <PasswordInput value={password} onChange={setPassword} placeholder="Password" autoComplete="current-password" />
                    <button
                      type="submit"
                      disabled={busy !== null}
                      className="btn-primary w-full disabled:opacity-50"
                    >
                      {busy === "password" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                      {busy === "password" ? "Signing in…" : "Sign in"}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={createAccount} className="mt-4 space-y-3">
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Name (optional)"
                      autoComplete="name"
                      maxLength={80}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      placeholder="Username"
                      autoComplete="username"
                      required
                      pattern="[A-Za-z0-9_.\-]{3,20}"
                      title="3-20 letters, numbers, dot, dash or underscore"
                      className={inputCls}
                    />
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="Email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      className={inputCls}
                    />
                    <PasswordInput value={regPassword} onChange={setRegPassword} placeholder="Password (10+ characters)" autoComplete="new-password" />
                    {regPassword && (
                      <div aria-live="polite">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4].map((i) => (
                            <span
                              key={i}
                              className={`h-1 flex-1 rounded-full transition-colors ${
                                passwordStrength(regPassword) >= i ? STRENGTH[passwordStrength(regPassword)].cls : "bg-line"
                              }`}
                            />
                          ))}
                        </div>
                        <p className="mt-1.5 text-[11.5px] text-slate2">
                          <span className="font-medium text-ink">{STRENGTH[passwordStrength(regPassword)].label}.</span>{" "}
                          {passwordProblem(regPassword, { username: regUsername, email: regEmail }) ?? "Looks good."}
                        </p>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={busy !== null}
                      className="btn-primary w-full disabled:opacity-50"
                    >
                      {busy === "password" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UserPlus className="h-4 w-4" />
                      )}
                      {busy === "password" ? "Creating account…" : "Create account"}
                    </button>
                    <p className="flex items-center justify-center gap-1.5 text-center text-xs text-faint">
                      <ShieldCheck className="h-3.5 w-3.5" /> Passwords are salted and hashed with scrypt. We never see them.
                    </p>
                  </form>
                )}
              </div>
            )}

            {mode === "demo" && (
              <div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    demo();
                  }}
                  className="mt-4 space-y-3"
                >
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className={inputCls}
                  />
                  <button
                    type="submit"
                    disabled={busy !== null}
                    className="btn-primary w-full disabled:opacity-50"
                  >
                    {busy === "demo" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                    {busy === "demo" ? "Signing in…" : "Try the demo account"}
                  </button>
                </form>
                <p className="mt-3 text-center text-xs text-faint">
                  No password needed. Demo data is saved in this browser only. Create an
                  account to sync across devices.
                </p>
              </div>
            )}

            {error && (
              <p className="mt-4 rounded-lg bg-cyber/10 px-3 py-2 text-xs text-cyber">
                {error}
              </p>
            )}

            {mode === "password" && (
              <p className="mt-6 text-center text-sm text-slate2">
                {authMode === "signin" ? "New to CareerNorth? " : "Already have an account? "}
                <button
                  onClick={() => setAuthMode(authMode === "signin" ? "signup" : "signin")}
                  className="font-semibold text-pulse underline decoration-pulse/30 underline-offset-4 hover:decoration-pulse"
                >
                  {authMode === "signin" ? "Create an account" : "Log in"}
                </button>
              </p>
            )}
            <p className="mt-3 text-center text-xs text-faint">
              <Link href="/" className="text-slate2 underline underline-offset-4 hover:text-ink">
                Back to the home page
              </Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPageClient(props: FormProps) {
  return (
    <Suspense>
      <LoginForm {...props} />
    </Suspense>
  );
}
