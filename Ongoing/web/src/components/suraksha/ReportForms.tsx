"use client";

import { FormEvent, useEffect, useState } from "react";
import { INCIDENT_CATEGORIES, LIGHT_FAULTS } from "@/lib/suraksha/domain";

function localDateTime(date = new Date()) {
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

async function locate(): Promise<{ lat: number | null; lon: number | null; error: string | null }> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return { lat: null, lon: null, error: "This browser cannot read a location. You can type coordinates or continue without them." };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude, error: null }),
      () => resolve({ lat: null, lon: null, error: "Location permission was denied. The report can still be saved without a road match." }),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  });
}

export function IncidentForm() {
  const [when, setWhen] = useState<"now" | "past">("now");
  const [category, setCategory] = useState<string>(INCIDENT_CATEGORIES[0]);
  const [occurred, setOccurred] = useState("");
  const [capturedAt, setCapturedAt] = useState<Date | null>(null);
  const [description, setDescription] = useState("");
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [note, setNote] = useState("Capturing the current time and requesting your location…");
  const [locating, setLocating] = useState(true);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const openedAt = new Date();
    setCapturedAt(openedAt);
    setOccurred(new Date(openedAt.getTime() - openedAt.getTimezoneOffset() * 60_000).toISOString().slice(0, 16));
    locate().then((fix) => {
      if (!active) return;
      setNote(fix.error || "Your current location was added automatically. You can edit the coordinates below.");
      if (fix.lat != null && fix.lon != null) {
        setLat(String(fix.lat));
        setLon(String(fix.lon));
      }
      setLocating(false);
    });
    return () => { active = false; };
  }, []);

  async function useGps() {
    setLocating(true);
    const fix = await locate();
    setNote(fix.error || "Location filled from this device.");
    if (fix.lat != null) setLat(String(fix.lat));
    if (fix.lon != null) setLon(String(fix.lon));
    setLocating(false);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setResult("");
    const captured = new Date();
    const res = await fetch("/api/suraksha/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category,
        when,
        occurred_at: when === "past" && occurred ? new Date(occurred).toISOString() : (capturedAt || captured).toISOString(),
        description,
        lat: lat ? Number(lat) : null,
        lon: lon ? Number(lon) : null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save the report. Sign in with the citizen account.");
      return;
    }
    const place = data.report.location?.display_name || data.report.location?.street_name || data.report.location?.district || data.report.location?.note;
    setResult(`${data.report.id} is submitted. Location: ${place || "not attached"}.`);
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <img src="/brand/scenes/incident-street.jpg" alt="Dim street scene for a harassment incident report" className="h-40 w-full rounded-2xl object-cover" />
      <h1 className="text-2xl font-bold text-[#17324D]">Report an incident</h1>
      <label className="block text-sm font-semibold">
        When
        <select className="mt-1 w-full rounded-lg border border-[#D8E0E8] bg-white px-3 py-2" value={when} onChange={(e) => setWhen(e.target.value as "now" | "past")}>
          <option value="now">Happening now</option>
          <option value="past">Happened in the past</option>
        </select>
      </label>
      <label className="block text-sm font-semibold">
        Incident type
        <select className="mt-1 w-full rounded-lg border border-[#D8E0E8] bg-white px-3 py-2" value={category} onChange={(e) => setCategory(e.target.value)}>
          {INCIDENT_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      {when === "now" ? (
        <label className="block text-sm font-semibold">
          Date and time
          <input readOnly className="mt-1 w-full rounded-lg border border-[#D8E0E8] bg-[#F5F7FA] px-3 py-2" value={capturedAt ? localDateTime(capturedAt) : "Capturing…"} />
        </label>
      ) : (
        <label className="block text-sm font-semibold">
          Date and time of the incident
          <input type="datetime-local" className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" value={occurred} onChange={(e) => setOccurred(e.target.value)} required />
        </label>
      )}
      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm font-semibold">Latitude<input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" value={lat} onChange={(e) => setLat(e.target.value)} inputMode="decimal" /></label>
        <label className="text-sm font-semibold">Longitude<input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" value={lon} onChange={(e) => setLon(e.target.value)} inputMode="decimal" /></label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={useGps} disabled={locating} className="rounded-lg border border-[#D8E0E8] bg-white px-3 py-2 text-sm font-semibold text-[#17324D] disabled:opacity-60">{locating ? "Getting location…" : "Refresh my location"}</button>
        <span className="text-xs text-[#64748B]">Location is optional. Coordinates are reverse-geocoded when the report is saved.</span>
      </div>
      {note && <p className="text-sm text-[#64748B]">{note}</p>}
      <label className="block text-sm font-semibold">
        Short description (optional)
        <textarea className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      {error && <p className="text-sm text-[#B42318]">{error}</p>}
      {result && <p className="rounded-lg bg-[#F0FDF4] p-3 text-sm text-[#15803D]">{result}</p>}
      <button className="h-12 w-full rounded-xl bg-[#0F766E] font-semibold text-white" type="submit">Submit report</button>
    </form>
  );
}

export function StreetlightForm() {
  const [fault, setFault] = useState<string>(LIGHT_FAULTS[0]);
  const [description, setDescription] = useState("");
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const res = await fetch("/api/suraksha/lights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fault, description, lat: lat ? Number(lat) : null, lon: lon ? Number(lon) : null }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Sign in with the citizen account first.");
      return;
    }
    setResult(`${data.light.id} is recorded. ${data.light.location.note} A municipality has not been contacted yet.`);
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <img src="/brand/scenes/safe-street.jpg" alt="Well-lit street showing the safer lighting this report supports" className="h-40 w-full rounded-2xl object-cover" />
      <h1 className="text-2xl font-bold text-[#17324D]">Report a streetlight problem</h1>
      <label className="block text-sm font-semibold">
        Fault
        <select className="mt-1 w-full rounded-lg border border-[#D8E0E8] bg-white px-3 py-2" value={fault} onChange={(e) => setFault(e.target.value)}>
          {LIGHT_FAULTS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm font-semibold">Latitude<input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" value={lat} onChange={(e) => setLat(e.target.value)} /></label>
        <label className="text-sm font-semibold">Longitude<input className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" value={lon} onChange={(e) => setLon(e.target.value)} /></label>
      </div>
      <button
        type="button"
        className="rounded-lg border border-[#D8E0E8] bg-white px-3 py-2 text-sm font-semibold"
        onClick={async () => {
          const fix = await locate();
          setNote(fix.error || "Location filled from this device.");
          if (fix.lat != null) setLat(String(fix.lat));
          if (fix.lon != null) setLon(String(fix.lon));
        }}
      >
        Use my location
      </button>
      {note && <p className="text-sm text-[#64748B]">{note}</p>}
      <label className="block text-sm font-semibold">
        Description (optional)
        <textarea className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      {error && <p className="text-sm text-[#B42318]">{error}</p>}
      {result && <p className="rounded-lg bg-[#F0FDF4] p-3 text-sm text-[#15803D]">{result}</p>}
      <button className="h-12 w-full rounded-xl bg-[#0F766E] font-semibold text-white" type="submit">Submit streetlight report</button>
    </form>
  );
}
