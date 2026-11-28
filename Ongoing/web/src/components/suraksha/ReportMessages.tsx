"use client";

import { useCallback, useEffect, useState } from "react";

type Msg = {
  id: string;
  sender_id: string;
  sender_role: string;
  body: string;
  created_at: string;
};

export function ReportMessages({ reportId }: { reportId: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    const res = await fetch(`/api/suraksha/messages?report_id=${encodeURIComponent(reportId)}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setError(data.error || "Could not load messages");
      setMessages([]);
      return;
    }
    setMessages(data.messages || []);
  }, [reportId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads conversation asynchronously.
    void load();
  }, [load]);

  async function send() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/suraksha/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report_id: reportId, body }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Send failed");
      setBody("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Send failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-2 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Messages</p>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {messages.length === 0 ? <p className="text-xs text-[var(--muted)]">No messages yet.</p> : null}
      <ul className="max-h-40 space-y-2 overflow-auto">
        {messages.map((m) => (
          <li key={m.id} className="rounded-lg bg-white px-2 py-1.5 text-xs">
            <span className="font-semibold text-[var(--navy)]">{m.sender_role}</span>
            <span className="text-[var(--muted)]"> · {new Date(m.created_at).toLocaleString("en-IN")}</span>
            <p className="mt-0.5 text-sm text-[var(--navy)]">{m.body}</p>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] px-2 py-1.5 text-sm"
          placeholder="Write a message…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <button
          type="button"
          disabled={busy || !body.trim()}
          className="rounded-lg bg-[var(--navy)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          onClick={() => void send()}
        >
          Send
        </button>
      </div>
    </div>
  );
}
