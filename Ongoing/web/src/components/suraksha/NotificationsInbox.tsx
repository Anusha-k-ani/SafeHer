"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Notice = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  delivery: string;
  status: string;
  kind?: string;
  related_id?: string | null;
  read: boolean;
};

function hrefForNotice(note: Notice): string | null {
  const kind = note.kind || "";
  if (kind.startsWith("sos")) return "/authority/alerts?view=sos";
  if (kind === "risk_alert") return "/authority/alerts?view=risk";
  if (kind.startsWith("incident") || kind === "message") return "/authority/incidents";
  if (kind === "assignment") return "/authority/my-tasks";
  if (kind === "streetlight") return "/authority/lights";
  if (note.related_id?.startsWith("SOS") || note.related_id?.toLowerCase().includes("sos")) {
    return "/authority/alerts?view=sos";
  }
  return null;
}

/** Shared inbox UI for citizen `/notifications` and authority `/authority/notifications`. */
export function NotificationsInbox({ compact = false }: { compact?: boolean }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError("");
    const res = await fetch("/api/suraksha/inbox", { cache: "no-store" });
    const data = await res.json();
    if (!data.ok) {
      setError("Sign in to see notifications.");
      setNotices([]);
      setUnread(0);
    } else {
      setNotices(data.notices || []);
      setUnread(data.unread_count ?? 0);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function markOne(id: string) {
    await fetch("/api/suraksha/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read", id }),
    });
    await load();
  }

  async function markAll() {
    await fetch("/api/suraksha/inbox", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
    await load();
  }

  return (
    <div className={compact ? "space-y-4 p-4 sm:p-6" : "mx-auto max-w-xl space-y-4 px-4 py-10"}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {!compact ? <h1 className="text-3xl font-bold text-[var(--navy)]">Notifications</h1> : null}
          <p className={`text-sm text-[var(--muted)] ${compact ? "" : "mt-1"}`}>
            Updates about reports and alerts. These are in-app notices only — not SMS or phone calls.
            {unread > 0 ? (
              <>
                {" "}
                Unread: <strong>{unread}</strong>
              </>
            ) : null}
          </p>
        </div>
        {unread > 0 ? (
          <button type="button" className="rounded-xl border px-3 py-2 text-sm font-semibold" onClick={() => void markAll()}>
            Mark all read
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-sm text-red-600">
          {error}{" "}
          <Link href="/login" className="underline">
            Login
          </Link>
        </p>
      ) : null}
      {loading ? <p className="text-sm text-[var(--muted)]">Loading…</p> : null}
      {notices.map((note) => {
        const href = hrefForNotice(note);
        return (
          <article
            key={note.id}
            className={`rounded-2xl border bg-white p-4 ${note.read ? "border-[var(--border)]" : "border-indigo-200 bg-indigo-50/40"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <strong>{note.title}</strong>
              <span className="text-xs font-semibold uppercase text-[var(--muted)]">{note.read ? "Read" : "New"}</span>
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">{note.body}</p>
            <p className="mt-2 text-xs text-[var(--muted)]">{new Date(note.created_at).toLocaleString("en-IN")}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              {href ? (
                <Link href={href} className="text-sm font-semibold text-indigo-600">
                  Open related item →
                </Link>
              ) : null}
              {!note.read ? (
                <button type="button" className="text-sm font-semibold text-indigo-600" onClick={() => void markOne(note.id)}>
                  Mark as read
                </button>
              ) : null}
            </div>
          </article>
        );
      })}
      {!loading && notices.length === 0 && !error ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">
          <p className="font-semibold text-[var(--navy)]">No notifications yet</p>
          <p className="mt-1">New reports, SOS updates, and assignments will appear here. Demo seed includes sample notices after Admin Control reset.</p>
        </div>
      ) : null}
    </div>
  );
}
