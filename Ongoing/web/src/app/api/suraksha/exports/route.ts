import { fail } from "@/lib/suraksha/http";
import { requireUser } from "@/lib/suraksha/http";
import { canCommandPatrol, canReviewIncidents, formatLocation } from "@/lib/suraksha/domain";
import {
  listAudit,
  listLightsForExport,
  listReports,
  listSosForExport,
  listTasksForExport,
} from "@/lib/suraksha/store";
import { existsSync, readFileSync } from "fs";
import path from "path";

function csv(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
}

function analysisJson(name: string): unknown {
  const file = path.join(process.cwd(), "..", "Module1_Analysis", "output", `${name}.json`);
  const fallback = path.join(process.cwd(), "public", "data", "analysis", `${name}.json`);
  const target = existsSync(file) ? file : fallback;
  if (!existsSync(target)) return null;
  return JSON.parse(readFileSync(target, "utf8"));
}

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    if (!canReviewIncidents(user.role)) throw new Error("Not allowed to export operational reports.");
    const kind = new URL(request.url).searchParams.get("kind") || "incidents";
    if (kind === "incidents") {
      const rows = await listReports(user.role, user.id);
      const body = csv([
        ["id", "category", "status", "occurred_at", "location", "district"],
        ...rows.map((row) => [row.id, row.category, row.status, row.occurred_at, formatLocation(row.location), row.location.district || ""]),
      ]);
      return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
    }
    if (kind === "hotspots") {
      const pack = analysisJson("hotspots") as { hotspot_id?: string; district?: string; report_count?: number; risk_level?: string; evidence_category?: string }[] | null;
      const rows = Array.isArray(pack) ? pack : [];
      const body = csv([
        ["hotspot_id", "district", "report_count", "incident_concern", "evidence"],
        ...rows.map((row) => [row.hotspot_id || "", row.district || "", String(row.report_count ?? ""), row.risk_level || "", row.evidence_category || ""]),
      ]);
      return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
    }
    if (kind === "coverage") {
      const pack = (analysisJson("coverage") || {}) as Record<string, unknown>;
      const body = csv([
        ["field", "value"],
        ...Object.entries(pack).filter(([, value]) => typeof value !== "object").map(([key, value]) => [key, String(value)]),
      ]);
      return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
    }
    if (kind === "sos") {
      const rows = await listSosForExport(user.role);
      const body = csv([
        ["id", "status", "assigned_unit_id", "suggested_unit_id", "location", "created_at"],
        ...rows.map((row) => [
          row.id,
          row.status,
          row.assigned_unit_id || "",
          row.suggested_unit_id || "",
          formatLocation(row.location),
          row.created_at,
        ]),
      ]);
      return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
    }
    if (kind === "tasks") {
      if (!canCommandPatrol(user.role) && user.role !== "admin") throw new Error("Not allowed to export tasks.");
      const rows = await listTasksForExport(user.role);
      const body = csv([
        ["id", "type", "status", "unit_id", "sos_id", "report_id", "district", "created_at"],
        ...rows.map((row) => [
          row.id,
          row.type,
          row.status,
          row.unit_id || "",
          row.sos_id || "",
          row.report_id || "",
          row.district || "",
          row.created_at,
        ]),
      ]);
      return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
    }
    if (kind === "lights") {
      const rows = await listLightsForExport(user.role);
      const body = csv([
        ["id", "fault", "status", "location", "created_at"],
        ...rows.map((row) => [row.id, row.fault, row.status, formatLocation(row.location), row.created_at]),
      ]);
      return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
    }
    if (kind === "audit") {
      if (user.role !== "admin" && user.role !== "supervisor") throw new Error("Not allowed to export audit.");
      const rows = await listAudit(user.role, 2000);
      const body = csv([
        ["id", "at", "actor_id", "action", "target", "detail"],
        ...rows.map((row) => [row.id, row.at, row.actor_id, row.action, row.target, row.detail]),
      ]);
      return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8" } });
    }
    throw new Error("Unknown export.");
  } catch (error) {
    return fail(error, 403);
  }
}
