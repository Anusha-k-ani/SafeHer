"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/suraksha/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, displayName, username, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Account creation failed. Please try again.");
        return;
      }

      if (data.needsConfirmation) {
        setMessage("Your account was created. Check your email to verify your address, then sign in.");
      } else {
        setMessage("Your account was created. You are now signed in.");
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-4 py-12">
      <Logo />
      <h1 className="mt-8 text-3xl font-bold text-[#0B1D33]">Create your citizen account</h1>
      <p className="mt-3 text-sm text-[#64748B]">
        Create an account to report concerns and keep track of your reports. Authority access is assigned separately.
      </p>
      <form onSubmit={onSubmit} className="mt-6 space-y-3 rounded-2xl border border-[#D8E0E8] bg-white p-5">
        <label className="block text-sm font-semibold text-[#1F2937]">
          Email
          <input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required />
        </label>
        <label className="block text-sm font-semibold text-[#1F2937]">
          Display name
          <input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" type="text" autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} required />
        </label>
        <label className="block text-sm font-semibold text-[#1F2937]">
          Username
          <input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" type="text" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value.toLowerCase())} minLength={3} maxLength={24} pattern="[a-z0-9_]{3,24}" title="Use 3–24 lowercase letters, numbers, or underscores." required />
          <span className="mt-1 block text-xs font-normal text-[#64748B]">3–24 lowercase letters, numbers, or underscores.</span>
        </label>
        <label className="block text-sm font-semibold text-[#1F2937]">
          Password
          <input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} maxLength={128} required />
          <span className="mt-1 block text-xs font-normal text-[#64748B]">Use at least 8 characters.</span>
        </label>
        <label className="block text-sm font-semibold text-[#1F2937]">
          Confirm password
          <input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} maxLength={128} required />
        </label>
        {error && <p role="alert" className="text-sm text-[#B42318]">{error}</p>}
        {message && (
          <div role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">
            <p>{message}</p>
            <Link href="/login" className="mt-2 inline-block font-semibold underline">Go to login</Link>
          </div>
        )}
        <button className="h-11 w-full rounded-lg bg-[#0F766E] text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-[#64748B]">
        Already registered? <Link href="/login" className="font-semibold text-[#0F766E] underline">Sign in</Link>
      </p>
    </main>
  );
}
