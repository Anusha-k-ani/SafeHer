import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function MetricCard({
  label,
  value,
  href,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  href?: string;
  icon?: LucideIcon;
  tone?: "default" | "critical" | "warning" | "success" | "indigo";
}) {
  const toneClass =
    tone === "critical"
      ? "border-red-200 bg-red-50/60"
      : tone === "warning"
        ? "border-amber-200 bg-amber-50/60"
        : tone === "success"
          ? "border-emerald-200 bg-emerald-50/60"
          : tone === "indigo"
            ? "border-indigo-200 bg-indigo-50/50"
            : "border-[var(--border)] bg-white";

  const body = (
    <div className={cn("rounded-2xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md", toneClass)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[var(--muted)]">{label}</p>
        {Icon ? (
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--navy)]/5 text-[var(--indigo)]">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-3xl font-bold tracking-tight text-[var(--navy)]">{value}</p>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block focus-visible:outline-none">
        {body}
      </Link>
    );
  }
  return body;
}
