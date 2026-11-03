"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";

export function AdminLoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/admin/dashboard";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#111827] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#111827]">Admin login</h1>
            <p className="text-sm text-[#6B7280]">SafeHer analytics portal</p>
          </div>
        </div>

        <p className="mb-4 rounded-lg bg-[#F3F4F6] px-3 py-2 text-sm text-[#374151]">
          Admin access uses Supabase Auth. Sign in through the main login page with an account assigned the admin role.
        </p>
        <a href={`/login?kind=authority&next=${encodeURIComponent(next)}`} className="flex h-11 w-full items-center justify-center rounded-xl bg-[#111827] text-sm font-semibold text-white hover:bg-[#374151]">
          Continue to Supabase sign in
        </a>

        <p className="mt-6 text-center text-sm text-[#6B7280]">
          <Link href="/" className="font-semibold text-[#7C3AED] hover:underline">
            ← Back to SafeHer
          </Link>
        </p>
      </div>
    </div>
  );
}
