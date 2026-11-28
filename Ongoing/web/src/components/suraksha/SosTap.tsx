"use client";

import { useState } from "react";
import Link from "next/link";
import { Phone, ShieldCheck } from "lucide-react";

export type SosResult =
  | {
      ok: true;
      text: string;
      alertId: string;
      status: string;
      assigned: boolean;
      assignedUnitId: string | null;
    }
  | { ok: false; text: string };

export async function sendEmergencyAlert(): Promise<SosResult> {
  let lat: number | null = null;
  let lon: number | null = null;
  let locationNote = "Location was not available.";
  if (typeof navigator !== "undefined" && navigator.geolocation) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 2500,
          maximumAge: 60000,
        });
      });
      lat = pos.coords.latitude;
      lon = pos.coords.longitude;
      locationNote = "Device location was attached.";
    } catch {
      locationNote = "Location was not shared. The alert was still saved.";
    }
  }
  const res = await fetch("/api/suraksha/sos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lat, lon }),
  });
  const data = await res.json();
  if (!res.ok) {
    return {
      ok: false,
      text: data.error || "Sign in as the citizen, then tap again. If you are in danger, call 112.",
    };
  }
  const alert = data.alert || {};
  const assigned = Boolean(alert.assigned_unit_id);
  return {
    ok: true,
    alertId: alert.id || "SOS",
    status: alert.status || "created",
    assigned,
    assignedUnitId: alert.assigned_unit_id || null,
    text: `${locationNote} ${alert.user_message || ""}`.trim(),
  };
}

export function useEmergencyAlert() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SosResult | null>(null);

  async function tap() {
    if (busy) return;
    setBusy(true);
    setResult(null);
    try {
      setResult(await sendEmergencyAlert());
    } catch {
      setResult({ ok: false, text: "The alert could not be sent. If you are in danger, call 112." });
    } finally {
      setBusy(false);
    }
  }

  return { busy, result, tap };
}

export function SosHomeCard() {
  const { busy, result, tap } = useEmergencyAlert();
  return (
    <div className="rounded-2xl border border-[#B42318] bg-[#FEF2F2] p-4 shadow-sm">
      <button
        type="button"
        onClick={tap}
        disabled={busy}
        className="flex w-full items-start gap-4 text-left disabled:opacity-70"
      >
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#B42318] text-white shadow-inner">
          <Phone className="h-6 w-6" aria-hidden />
        </span>
        <span>
          <span className="block text-lg font-bold text-[#17324D]">{busy ? "Sending alert…" : "SOS Emergency"}</span>
          <span className="mt-1 block text-sm text-[#64748B]">
            One tap saves an in-app emergency report. Location is added if allowed. This does not call 112 or a live control room.
          </span>
        </span>
      </button>
      {result?.ok === false && <p className="mt-3 text-sm text-[#B42318]">{result.text}</p>}
      {result?.ok === true && (
        <div className="mt-4 space-y-2 rounded-xl border border-teal-200 bg-white/90 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-1 text-xs font-bold text-teal-900">
              <ShieldCheck className="h-3.5 w-3.5" />
              {result.alertId}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              {result.status.replaceAll("_", " ")}
            </span>
            {result.assigned ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                Nearest unit assigned (in-app)
              </span>
            ) : (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
                Waiting for an on-duty unit
              </span>
            )}
          </div>
          <p className="text-sm text-[#1F2937]">{result.text}</p>
          <p className="text-xs font-semibold text-[#B42318]">If you are in danger, call 112 now.</p>
          <Link href="/notifications" className="inline-block text-sm font-semibold text-teal-700 hover:underline">
            Open notifications for updates →
          </Link>
        </div>
      )}
    </div>
  );
}
