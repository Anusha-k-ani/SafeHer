import { readFile } from "fs/promises";
import path from "path";
import Link from "next/link";
import { requireRoles } from "@/lib/suraksha/guard";

type DistrictRow = {
  district: string;
  streets: number;
  lamp_within_300m: number;
  lit_tag_filled: number;
  cctv_within_500m: number;
};

type Coverage = {
  generated_at?: string;
  base_dataset?: {
    streets: number;
    districts_with_streets: number;
    lamp_within_300m: number;
    lit_tag_filled: number;
    cctv_within_500m: number;
    note: string;
    by_district: DistrictRow[];
  };
  streetlights?: {
    rows: number;
    expected_query_count: number;
    import_complete: boolean;
    pages_done: number;
    by_authority: Record<string, number>;
    by_district: { district: string; poles: number }[];
    status_note: string;
    district_method: string;
    retrieved_at?: string;
  };
  cctv?: {
    cameras: number;
    sources: Record<string, number>;
    districts_without_records: string[];
    by_district: { district: string; cameras: number }[];
    note: string;
  };
  sources?: { name: string; url: string; provider: string; access: string; coverage: string }[];
};

type AnalysisCoverage = {
  districts_with_classified_rows?: number;
  districts_in_state?: number;
  geographic_coverage_note?: string;
  eligible_incidents?: number;
  last_successful_analysis?: string;
};

async function loadJson<T>(rel: string): Promise<T | null> {
  try {
    const file = path.join(process.cwd(), "public/data/analysis", rel);
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

export default async function Page() {
  await requireRoles(["supervisor", "reviewer", "admin"], "/authority/coverage");
  const coverage = await loadJson<Coverage>("infrastructure_coverage.json");
  const analysisCoverage = await loadJson<AnalysisCoverage>("coverage.json");
  const base = coverage?.base_dataset;
  const lights = coverage?.streetlights;
  const cctv = coverage?.cctv;

  if (!base && !cctv && !lights && !analysisCoverage) {
    return (
      <div className="space-y-3 p-4 sm:p-6">
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">
          <p className="font-semibold text-[var(--navy)]">Coverage files are not on this server yet</p>
          <p className="mt-1">
            Missing inventory is a data gap — not proof streets are safe. Import Module1 outputs or use{" "}
            <Link href="/authority/data" className="font-semibold text-indigo-600">
              Admin Control
            </Link>{" "}
            after analysis refresh.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <p className="max-w-3xl text-sm text-[var(--muted)]">
        Counts come from project inventory files. A missing street light or camera is a gap in the map — not evidence the street is dark
        or unwatched. Generated {coverage?.generated_at || analysisCoverage?.last_successful_analysis || "from the last import"}.
      </p>

      {analysisCoverage ? (
        <div className="rounded-2xl border border-[var(--border)] bg-white p-4 text-sm">
          <p className="font-semibold text-[var(--navy)]">Analysis coverage</p>
          <p className="mt-1 text-[var(--muted)]">{analysisCoverage.geographic_coverage_note}</p>
          <p className="mt-2 text-[var(--navy)]">
            Classified districts: {analysisCoverage.districts_with_classified_rows ?? "—"} / {analysisCoverage.districts_in_state ?? 30}
            {analysisCoverage.eligible_incidents != null ? ` · eligible reports ${analysisCoverage.eligible_incidents}` : ""}
          </p>
        </div>
      ) : null}

      {base ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <article className="rounded-2xl border border-[var(--border)] bg-white p-4">
              <p className="text-sm text-[var(--muted)]">OSM streets scanned</p>
              <p className="mt-1 text-3xl font-bold text-[var(--navy)]">{base.streets.toLocaleString("en-IN")}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{base.districts_with_streets} districts</p>
            </article>
            <article className="rounded-2xl border border-[var(--border)] bg-white p-4">
              <p className="text-sm text-[var(--muted)]">KSRSAC poles with a light fitting</p>
              <p className="mt-1 text-3xl font-bold text-[var(--navy)]">{(lights?.rows || 0).toLocaleString("en-IN")}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {lights?.import_complete ? "Import finished" : `Import progress: ${lights?.pages_done || 0} pages`}
              </p>
            </article>
            <article className="rounded-2xl border border-[var(--border)] bg-white p-4">
              <p className="text-sm text-[var(--muted)]">Camera positions on file</p>
              <p className="mt-1 text-3xl font-bold text-[var(--navy)]">{(cctv?.cameras || 0).toLocaleString("en-IN")}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {cctv ? `${cctv.districts_without_records.length} districts have no camera row` : "CCTV section not in file"}
              </p>
            </article>
          </div>
          <p className="max-w-3xl text-sm text-[var(--navy)]">{base.note}</p>
          <p className="max-w-3xl text-sm text-[var(--muted)]">
            Mapped lamps within 300 m: {base.lamp_within_300m.toLocaleString("en-IN")}. Streets with an OSM lit tag:{" "}
            {base.lit_tag_filled.toLocaleString("en-IN")}. Streets with a mapped camera within 500 m:{" "}
            {base.cctv_within_500m.toLocaleString("en-IN")}.
          </p>
          <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-white">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2 font-medium">District</th>
                  <th className="px-3 py-2 font-medium">Streets</th>
                  <th className="px-3 py-2 font-medium">Lamps within 300 m</th>
                  <th className="px-3 py-2 font-medium">OSM lit tag</th>
                  <th className="px-3 py-2 font-medium">Camera within 500 m</th>
                </tr>
              </thead>
              <tbody>
                {base.by_district.map((row) => (
                  <tr key={row.district} className="border-b border-[var(--border)] last:border-0">
                    <td className="px-3 py-2">{row.district}</td>
                    <td className="px-3 py-2">{row.streets.toLocaleString("en-IN")}</td>
                    <td className="px-3 py-2">{row.lamp_within_300m.toLocaleString("en-IN")}</td>
                    <td className="px-3 py-2">{row.lit_tag_filled.toLocaleString("en-IN")}</td>
                    <td className="px-3 py-2">{row.cctv_within_500m.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Street inventory (`infrastructure_coverage.json` base dataset) is incomplete. Analysis coverage above may still be useful.
        </div>
      )}

      {lights ? (
        <section className="space-y-2">
          <h2 className="text-xl font-bold text-[var(--navy)]">Street-light import</h2>
          <p className="max-w-3xl text-sm">{lights.status_note}</p>
          <p className="max-w-3xl text-sm text-[var(--muted)]">{lights.district_method}</p>
        </section>
      ) : null}

      {cctv ? (
        <section className="space-y-2">
          <h2 className="text-xl font-bold text-[var(--navy)]">CCTV inventory</h2>
          <p className="max-w-3xl text-sm">{cctv.note}</p>
          <p className="text-sm text-[var(--muted)]">
            Sources: {Object.entries(cctv.sources).map(([name, count]) => `${name} ${count.toLocaleString("en-IN")}`).join(", ")}.
          </p>
          {cctv.districts_without_records.length ? (
            <p className="max-w-3xl text-sm">No camera row: {cctv.districts_without_records.join(", ")}.</p>
          ) : null}
        </section>
      ) : null}

      {(coverage?.sources || []).length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-[var(--navy)]">Sources checked</h2>
          <div className="grid gap-3">
            {(coverage?.sources || []).map((source) => (
              <article key={source.url} className="rounded-2xl border border-[var(--border)] bg-white p-4">
                <h3 className="font-semibold text-[var(--navy)]">{source.name}</h3>
                <p className="text-sm text-[var(--muted)]">{source.provider}</p>
                <p className="mt-1 text-sm">{source.access}</p>
                <p className="mt-1 text-sm">{source.coverage}</p>
                <p className="mt-1 break-all text-sm text-teal-700">{source.url}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
