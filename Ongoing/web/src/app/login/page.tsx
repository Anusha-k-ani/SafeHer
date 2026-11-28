"use client";

import { FormEvent, useEffect, useRef, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { useSession } from "@/lib/suraksha/session-context";

const DEMO_PASSWORD = "suraksha-demo";

function LoginForm() {
  const router = useRouter();
  const { refresh } = useSession();
  const params = useSearchParams();
  const demoUser = (params.get("demo") || "").trim().toLowerCase();
  const [kind, setKind] = useState<"user" | "authority">(
    params.get("kind") === "authority" || demoUser === "reviewer" || demoUser === "supervisor" || demoUser === "admin"
      ? "authority"
      : "user",
  );
  const [email, setEmail] = useState(demoUser || "");
  const [password, setPassword] = useState(demoUser ? DEMO_PASSWORD : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const autoTried = useRef(false);

  async function signIn(emailValue: string, passwordValue: string, loginKind: "user" | "authority") {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/suraksha/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: emailValue, password: passwordValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed");
        return;
      }
      if (loginKind === "user" && data.role !== "public") {
        setError("That account is an authority login. Switch to Authority Login.");
        await fetch("/api/suraksha/session", { method: "DELETE", credentials: "same-origin" });
        return;
      }
      if (loginKind === "authority" && data.role === "public") {
        setError("That account is a public login. Switch to User Login.");
        await fetch("/api/suraksha/session", { method: "DELETE", credentials: "same-origin" });
        return;
      }
      await refresh();
      const requestedNext = params.get("next");
      const nextPath = requestedNext?.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : data.home || "/";
      window.location.assign(nextPath);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!demoUser || autoTried.current) return;
    autoTried.current = true;
    void signIn(demoUser, DEMO_PASSWORD, kind);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoUser]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await signIn(email, password, kind);
  }

  return (
    <main className="grain relative min-h-full overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(900px_420px_at_10%_-10%,rgba(20,184,166,0.18),transparent_55%),linear-gradient(180deg,#eef4f8,#e4eef5)]" />
      <div className="relative mx-auto grid min-h-[100dvh] max-w-6xl lg:grid-cols-2">
        <section className="relative hidden overflow-hidden lg:block">
          <img src="/brand/actions/map.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071524] via-[#0b1d33]/70 to-[#0b1d33]/30" />
          <div className="relative flex h-full flex-col justify-end p-10 text-white">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-teal-300">SurakshaSetu</p>
            <h1 className="mt-4 font-[family-name:var(--font-display)] text-5xl font-bold leading-none">
              Every Street Deserves to Feel Safe.
            </h1>
            <p className="mt-4 max-w-md text-white/75">
              One account for citizens and authorities — report concerns, review cases, and stay informed.
            </p>
          </div>
        </section>

        <section className="relative flex flex-col justify-center px-4 py-12 sm:px-8">
          <div className="mx-auto w-full max-w-md">
            <Logo />
            <p className="mt-5 text-sm text-[#64748B]">Safe Spaces. Stronger Communities.</p>

            <div className="mt-7 grid grid-cols-2 gap-1 rounded-2xl bg-[#0B1D33]/5 p-1.5 ring-1 ring-[#0B1D33]/10">
              {(["user", "authority"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setKind(item)}
                  className={`rounded-xl px-3 py-3 text-sm font-semibold transition ${
                    kind === item ? "bg-[#0F766E] text-white shadow-lg shadow-teal-900/20" : "text-[#17324D] hover:bg-white/70"
                  }`}
                >
                  {item === "user" ? "User Login" : "Authority Login"}
                </button>
              ))}
            </div>

            <form onSubmit={onSubmit} className="surface-panel mt-5 space-y-4 p-6">
              <label className="block text-sm font-semibold text-[#1F2937]">
                Email or demo username
                <input
                  className="mt-1.5 w-full rounded-xl border border-[#D5DEE8] bg-white/90 px-3.5 py-3 outline-none transition focus:border-teal-500"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                  required
                />
              </label>
              <label className="block text-sm font-semibold text-[#1F2937]">
                Password
                <input
                  className="mt-1.5 w-full rounded-xl border border-[#D5DEE8] bg-white/90 px-3.5 py-3 outline-none transition focus:border-teal-500"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
              </label>
              {error && <p className="text-sm text-[#B42318]">{error}</p>}
              <button
                className="h-12 w-full rounded-full bg-[#0F766E] text-sm font-semibold text-white shadow-[0_12px_28px_rgba(15,118,110,0.28)] transition hover:-translate-y-0.5 disabled:opacity-60"
                type="submit"
                disabled={busy}
              >
                {busy ? "Signing in…" : "Sign in"}
              </button>
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  ["anu", "user"],
                  ["citizen", "user"],
                  ["reviewer", "authority"],
                ].map(([user, loginKind]) => (
                  <button
                    key={user}
                    type="button"
                    className="rounded-full border border-[#D5DEE8] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1D33] transition hover:border-teal-500 hover:text-teal-800"
                    onClick={() => {
                      setKind(loginKind as "user" | "authority");
                      setEmail(user);
                      setPassword(DEMO_PASSWORD);
                      void signIn(user, DEMO_PASSWORD, loginKind as "user" | "authority");
                    }}
                  >
                    Demo: {user}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#64748B]">
                Local demo password is <strong>suraksha-demo</strong>.
              </p>
            </form>

            {kind === "user" && (
              <p className="mt-5 text-center text-sm text-[#64748B]">
                Don&apos;t have an account?{" "}
                <Link href="/signup" className="font-semibold text-[#0F766E] underline">
                  Sign up
                </Link>
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
