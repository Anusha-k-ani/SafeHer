export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white px-5 py-10 text-center">
      <p className="text-sm font-semibold text-[var(--navy)]">{title}</p>
      {body ? <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">{body}</p> : null}
    </div>
  );
}
