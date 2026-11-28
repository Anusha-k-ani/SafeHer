import { RiskAlertButton } from "@/components/suraksha/RiskAlertButton";
import Link from "next/link";

const DISCLAIMER =
  "Call 112. SurakshaSetu records in-app reports and Risk Alerts. It does not dispatch police, send SMS, or replace emergency services.";

export default function SosPage() {
  return (
    <div className="bg-[#0B1D33] px-4 py-10 text-white">
      <div className="mx-auto max-w-xl space-y-5">
        <h1 className="text-3xl font-bold">Emergency SOS</h1>
        <p className="text-sm text-white/70">
          If you are in danger, call 112 first. You can also create an in-app emergency report for authorities reviewing SurakshaSetu.
        </p>
        <p className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">{DISCLAIMER}</p>
        <a href="tel:112" className="flex h-12 items-center justify-center rounded-xl bg-red-600 font-semibold text-white">
          Call 112
        </a>
        <RiskAlertButton />
        <Link href="/my-reports" className="inline-block text-sm font-semibold text-teal-300">
          My reports
        </Link>
      </div>
    </div>
  );
}
