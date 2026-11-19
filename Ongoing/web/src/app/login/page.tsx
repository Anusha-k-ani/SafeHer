"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Suspense } from "react";
import { useSession } from "@/lib/suraksha/session-context";

function LoginForm() {
  const router = useRouter();
  const { refresh } = useSession();
  const params = useSearchParams();
  const [kind, setKind] = useState<"user" | "authority">(params.get("kind") === "authority" ? "authority" : "user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const res = await fetch("/api/suraksha/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Sign-in failed");
      return;
    }
    if (kind === "user" && data.role !== "public") {
      setError("That account is an authority login. Switch to Authority Login.");
      await fetch("/api/suraksha/session", { method: "DELETE" });
      return;
    }
    if (kind === "authority" && data.role === "public") {
      setError("That account is a public login. Switch to User Login.");
      await fetch("/api/suraksha/session", { method: "DELETE" });
      return;
    }
    await refresh();
    const requestedNext = params.get("next");
    const nextPath = requestedNext?.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : data.home || "/";
    router.push(nextPath);
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-4 py-12">
      <Logo />
      <p className="mt-6 text-sm text-[#64748B]">
        SurakshaSetu — Safe Spaces. Stronger Communities.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-white p-1">
        {(["user", "authority"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setKind(item);
            }}
            className={`rounded-lg px-3 py-3 text-sm font-semibold ${kind === item ? "bg-[#0F766E] text-white" : "text-[#17324D]"}`}
          >
            {item === "user" ? "User Login" : "Authority Login"}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="mt-4 space-y-3 rounded-2xl border border-[#D8E0E8] bg-white p-5">
        <label className="block text-sm font-semibold text-[#1F2937]">
          Email
          <input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        </label>
        <label className="block text-sm font-semibold text-[#1F2937]">
          Password
          <input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        {error && <p className="text-sm text-[#B42318]">{error}</p>}
        <button className="h-11 w-full rounded-lg bg-[#0F766E] text-sm font-semibold text-white" type="submit">
          Sign in
        </button>
        <p className="text-xs text-[#64748B]">Sign in with the email and password provided for your Supabase account. Access depends on the role assigned to your profile.</p>
      </form>
      {kind === "user" && (
        <p className="mt-5 text-center text-sm text-[#64748B]">
          Don&apos;t have an account? <Link href="/signup" className="font-semibold text-[#0F766E] underline">Sign up</Link>
        </p>
      )}
      <p className="mt-4 text-center text-sm text-[#64748B]">
        Just exploring? <Link href="/demo/citizen" className="font-semibold text-[#0F766E] underline">Citizen demo</Link>
        {" · "}<Link href="/demo/authority" className="font-semibold text-[#0F766E] underline">Authority demo</Link>
      </p>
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
