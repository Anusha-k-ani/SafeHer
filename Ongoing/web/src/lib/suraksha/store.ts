import { existsSync, readFileSync } from "fs";
import { INCIDENT_CATEGORIES } from "./domain";
import { loadDurable, saveDurable, type SurakshaDb } from "./persist";
import { enrichPlace, osrmDrivingEtaMinutes } from "./geocode";
import path from "path";
import {
  DEMO_USERS,
  canCommandPatrol,
  canManageLights,
  canReviewIncidents,
  canVerifyRepair,
  formatLocation,
  matchDistrict,
  moveLight,
  moveSos,
  moveTask,
  suggestNearestUnit,
  type DistrictPoint,
  type LightStatus,
  type LocationFix,
  type Role,
  type SosStatus,
  type TaskStatus,
} from "./domain";

export type NoticeStatus = "created" | "pending" | "delivered" | "read" | "failed";
export type NoticeKind =
  | "incident_submitted"
  | "incident_status"
  | "sos_submitted"
  | "sos_status"
  | "assignment"
  | "risk_alert"
  | "message"
  | "streetlight"
  | "general";

export type IncidentStatus = "submitted" | "under_review" | "verified" | "flagged";

export type ReportReviewEvent = {
  at: string;
  by: string;
  status: IncidentStatus;
  note: string;
};

export type IncidentReport = {
  id: string;
  owner_id: string;
  category: string;
  when: "now" | "past";
  occurred_at: string;
  description: string;
  location: LocationFix;
  status: IncidentStatus;
  flag_reason: string | null;
  client_id: string | null;
  simulated: false;
  created_at: string;
  /** Officer actions on this report (in-app review trail). */
  review_history: ReportReviewEvent[];
};

export type SosAlert = {
  id: string;
  owner_id: string;
  status: SosStatus;
  location: LocationFix;
  suggested_unit_id: string | null;
  assigned_unit_id: string | null;
  simulated_dispatch: true;
  user_message: string;
  created_at: string;
  updated_at: string;
};

export type PatrolUnit = {
  id: string;
  name: string;
  district: string;
  member_user_id: string;
  availability: "available" | "assigned" | "unavailable";
  simulated: true;
  location_status: "unavailable" | "depot" | "duty";
  location_note: string;
  last_latitude: number | null;
  last_longitude: number | null;
  last_location_at: string | null;
};

export type PatrolTask = {
  id: string;
  type: string;
  status: TaskStatus;
  unit_id: string | null;
  district: string | null;
  latitude: number | null;
  longitude: number | null;
  instruction: string;
  sos_id: string | null;
  report_id: string | null;
  history: { at: string; by: string; status: TaskStatus; note: string }[];
  created_at: string;
};

export type StreetlightReport = {
  id: string;
  owner_id: string;
  fault: string;
  description: string;
  location: LocationFix;
  status: LightStatus;
  rejection_reason: string | null;
  simulated_referral: true;
  created_at: string;
  updated_at: string;
};

export type Notice = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  /** In-app only — never implies SMS/email/push delivery. */
  delivery: "in_app_only";
  status: NoticeStatus;
  kind: NoticeKind;
  event_key: string;
  related_id: string | null;
  created_at: string;
  read: boolean;
  read_at: string | null;
};

export type ReportMessage = {
  id: string;
  report_id: string;
  sender_id: string;
  sender_role: Role;
  body: string;
  created_at: string;
  read_by: string[];
};

export type RiskSubscription = {
  id: string;
  user_id: string;
  /** District or area label from analysis (case-insensitive match). */
  area: string;
  created_at: string;
};

export type Audit = { id: string; at: string; actor_id: string; action: string; target: string; detail: string };

type Db = SurakshaDb;

async function load(): Promise<Db> {
  return loadDurable();
}

async function save(db: Db) {
  await saveDurable(db);
}

function nextId(db: Db, prefix: string): string {
  const id = `${prefix}-${String(db.seq).padStart(4, "0")}`;
  db.seq += 1;
  return id;
}

function audit(db: Db, actor: string, action: string, target: string, detail: string) {
  db.audit.unshift({ id: nextId(db, "AUD"), at: new Date().toISOString(), actor_id: actor, action, target, detail });
}

function authorityReviewerIds(): string[] {
  return DEMO_USERS.filter((u) => u.role === "supervisor" || u.role === "reviewer" || u.role === "admin").map((u) => u.id);
}

/** Idempotent in-app notice. Returns null if this event_key was already delivered to the user. */
function notify(
  db: Db,
  userId: string,
  title: string,
  body: string,
  opts?: { event_key?: string; kind?: NoticeKind; related_id?: string | null },
): Notice | null {
  const eventKey = opts?.event_key || `once:${userId}:${title}:${body.slice(0, 80)}`;
  if (db.notices.some((n) => n.user_id === userId && n.event_key === eventKey)) return null;
  const row: Notice = {
    id: nextId(db, "NTF"),
    user_id: userId,
    title,
    body,
    delivery: "in_app_only",
    status: "delivered",
    kind: opts?.kind || "general",
    event_key: eventKey,
    related_id: opts?.related_id ?? null,
    created_at: new Date().toISOString(),
    read: false,
    read_at: null,
  };
  db.notices.unshift(row);
  return row;
}

function notifyAuthorities(
  db: Db,
  title: string,
  body: string,
  opts: { event_key: string; kind: NoticeKind; related_id?: string | null },
) {
  for (const id of authorityReviewerIds()) {
    notify(db, id, title, body, opts);
  }
}

let districtsCache: DistrictPoint[] | null = null;

export function districtPoints(): DistrictPoint[] {
  if (districtsCache) return districtsCache;
  const file = path.join(process.cwd(), "..", "Module1_Analysis", "input", "osm_districts.json");
  if (!existsSync(file)) return [];
  let pack: { districts?: { district: string; latitude: number; longitude: number }[] } = {};
  try {
    pack = JSON.parse(readFileSync(file, "utf8")) as { districts?: { district: string; latitude: number; longitude: number }[] };
  } catch {
    return [];
  }
  districtsCache = (pack.districts || []).map((d) => ({
    district: d.district,
    latitude: d.latitude,
    longitude: d.longitude,
  }));
  return districtsCache;
}

function assertOccurredAt(value: string) {
  const when = Date.parse(value);
  if (Number.isNaN(when)) throw new Error("Occurrence time is invalid.");
  if (when > Date.now() + 60_000) throw new Error("Occurrence time cannot be in the future.");
}

export async function createReport(ownerId: string, input: { category: string; when: "now" | "past"; occurred_at: string; description?: string; lat: number | null; lon: number | null; client_id?: string }): Promise<IncidentReport> {
  if (!(INCIDENT_CATEGORIES as readonly string[]).includes(input.category)) {
    throw new Error("Choose a listed incident type.");
  }
  if (input.lat != null || input.lon != null) {
    if (typeof input.lat !== "number" || typeof input.lon !== "number" || !Number.isFinite(input.lat) || !Number.isFinite(input.lon)) {
      throw new Error("Location must be numeric latitude and longitude, or omitted.");
    }
    if (input.lat < 11.5 || input.lat > 18.6 || input.lon < 74 || input.lon > 78.6) {
      throw new Error("Location is outside the Karnataka map used by this project.");
    }
  }
  if (!input.occurred_at) throw new Error("Occurrence time is required.");
  assertOccurredAt(input.occurred_at);
  if ((input.description || "").trim().length < 8) {
    throw new Error("Please describe what happened in at least a short sentence.");
  }
  const db = await load();
  if (input.client_id) {
    const key = `${ownerId}:${input.client_id}`;
    if (db.client_keys.includes(key)) throw new Error("This submission was already received.");
    db.client_keys.push(key);
  }
  const createdAt = new Date().toISOString();
  const row: IncidentReport = {
    id: nextId(db, "INC"),
    owner_id: ownerId,
    category: input.category,
    when: input.when,
    occurred_at: input.occurred_at,
    description: (input.description || "").slice(0, 500),
    location: await enrichPlace(matchDistrict(input.lat, input.lon, districtPoints())),
    status: "submitted",
    flag_reason: null,
    client_id: input.client_id || null,
    simulated: false,
    created_at: createdAt,
    review_history: [{ at: createdAt, by: ownerId, status: "submitted", note: "Citizen submitted this report." }],
  };
  db.reports.unshift(row);
  notify(db, ownerId, "Report submitted", `Your report ${row.id} has been submitted. This is not a police FIR.`, {
    event_key: `report.created.owner:${row.id}`,
    kind: "incident_submitted",
    related_id: row.id,
  });
  notifyAuthorities(db, "A new incident report has been submitted", `${row.id} — ${row.category}`, {
    event_key: `report.created.authority:${row.id}`,
    kind: "incident_submitted",
    related_id: row.id,
  });
  audit(db, ownerId, "report.create", row.id, row.category);
  await save(db);
  return row;
}

export async function listReports(role: Role, userId: string): Promise<IncidentReport[]> {
  const db = await load();
  if (role === "public" || role === "patrol") return db.reports.filter((r) => r.owner_id === userId);
  if (role === "municipal") return [];
  return db.reports;
}

const STATUS_LABEL: Record<IncidentStatus, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  verified: "Verified",
  flagged: "Flagged",
};

export async function reviewReport(actor: { id: string; role: Role }, id: string, status: IncidentStatus, reason?: string) {
  if (!canReviewIncidents(actor.role)) throw new Error("Not allowed to review incidents.");
  const db = await load();
  const row = db.reports.find((r) => r.id === id);
  if (!row) throw new Error("Report not found.");
  if (!Array.isArray(row.review_history)) row.review_history = [];
  const allowed: Record<IncidentStatus, IncidentStatus[]> = {
    submitted: ["under_review", "flagged"],
    under_review: ["verified", "flagged"],
    verified: [],
    flagged: ["under_review"],
  };
  const fromStatus = row.status as IncidentStatus;
  if (!allowed[fromStatus].includes(status)) throw new Error(`Cannot move from ${row.status} to ${status}`);
  let note = "";
  if (status === "under_review") note = "Officer started review.";
  if (status === "verified") note = "Officer verified this report.";
  if (status === "flagged") {
    const text = (reason || "").trim();
    if (text.length < 3) throw new Error("A reason is required to flag a report.");
    row.flag_reason = text.slice(0, 300);
    note = `Flagged: ${row.flag_reason}`;
  }
  row.status = status;
  row.review_history.unshift({ at: new Date().toISOString(), by: actor.id, status, note });
  audit(db, actor.id, "report.review", id, status === "flagged" ? `flagged:${row.flag_reason}` : status);
  notify(
    db,
    row.owner_id,
    "Your report status has been updated",
    `Report ${id} is now ${STATUS_LABEL[status]}.`,
    {
      event_key: `report.status:${id}:${status}`,
      kind: "incident_status",
      related_id: id,
    },
  );

  let followUpTask: PatrolTask | null = null;
  if (status === "verified") {
    const lat = row.location?.latitude ?? null;
    const lon = row.location?.longitude ?? null;
    const nearest = suggestNearestUnit(lat, lon, db.units);
    if (nearest && nearest.unit.availability === "available") {
      const unit = db.units.find((u) => u.id === nearest.unit.id)!;
      followUpTask = {
        id: nextId(db, "TSK"),
        type: "Attend a current incident",
        status: "notified",
        unit_id: unit.id,
        district: row.location.district,
        latitude: lat,
        longitude: lon,
        instruction: `Follow-up for verified report ${row.id} (~${nearest.distance_km.toFixed(1)} km). In-app task only — not radio dispatch.`,
        sos_id: null,
        report_id: row.id,
        history: [
          { at: new Date().toISOString(), by: actor.id, status: "created", note: "auto after verify" },
          { at: new Date().toISOString(), by: actor.id, status: "notified", note: "nearest unit" },
        ],
        created_at: new Date().toISOString(),
      };
      unit.availability = "assigned";
      db.tasks.unshift(followUpTask);
      notify(db, unit.member_user_id, "New task assigned", `${followUpTask.id} — verified report ${row.id}.`, {
        event_key: `task.verified:${followUpTask.id}`,
        kind: "assignment",
        related_id: followUpTask.id,
      });
      audit(db, actor.id, "task.auto_verify", followUpTask.id, unit.id);
    } else {
      notifyAuthorities(db, "Verified report needs patrol follow-up", `${row.id} — no on-duty unit with position.`, {
        event_key: `report.verified.needs_patrol:${row.id}`,
        kind: "assignment",
        related_id: row.id,
      });
    }
  }

  await save(db);
  return row;
}

export async function createSos(ownerId: string, lat: number | null, lon: number | null): Promise<SosAlert> {
  const db = await load();
  const recent = db.sos.find((row) => {
    if (row.owner_id !== ownerId || ["resolved", "cancelled"].includes(row.status)) return false;
    if (Date.now() - Date.parse(row.created_at) >= 90_000) return false;
    const sameMissing = lat == null && lon == null && row.location.latitude == null;
    const samePoint =
      lat != null &&
      lon != null &&
      row.location.latitude != null &&
      row.location.longitude != null &&
      row.location.latitude.toFixed(4) === lat.toFixed(4) &&
      row.location.longitude.toFixed(4) === lon.toFixed(4);
    return sameMissing || samePoint;
  });
  if (recent) {
    // Dedupe hits can outlive a lost task row after isolate/file skew — heal before return.
    if (recent.assigned_unit_id && !db.tasks.some((t) => t.sos_id === recent.id)) {
      const unit = db.units.find((u) => u.id === recent.assigned_unit_id);
      if (unit) {
        applySosAssignment(db, "system-nearest", recent, unit, "Nearest on-duty auto-assign (healed). Not live CAD.");
        await save(db);
      }
    }
    return recent;
  }
  const location = await enrichPlace(matchDistrict(lat, lon, districtPoints()));
  let status: SosStatus = "created";
  let message = "Your emergency report was saved in SurakshaSetu. Call 112 if you are in danger.";
  if (location.match_status === "missing") {
    status = moveSos(status, "location_unavailable");
    message = "Your emergency report was saved, but location was not available. Call 112 if you need help now.";
  } else {
    status = moveSos(status, "notification_attempted");
    message = "Your emergency report was saved and authorities can view it in SurakshaSetu. This does not call 112 or send SMS.";
  }
  // Ensure demo/legacy units have a depot position so nearest works after cold upgrades.
  for (const u of db.units) {
    if (u.last_latitude == null || u.last_longitude == null) {
      const depot = districtPoints().find((d) => d.district === u.district);
      if (depot) {
        u.last_latitude = depot.latitude;
        u.last_longitude = depot.longitude;
        u.last_location_at = u.last_location_at || new Date().toISOString();
        u.location_status = u.location_status === "unavailable" ? "depot" : u.location_status;
      }
    }
  }
  const nearest = suggestNearestUnit(location.latitude, location.longitude, db.units);
  let suggested = nearest ? db.units.find((u) => u.id === nearest.unit.id) || null : null;
  if (!suggested) {
    suggested =
      db.units.find((u) => u.availability === "available" && u.district === location.district) ||
      db.units.find((u) => u.availability === "available") ||
      null;
  }
  const row: SosAlert = {
    id: nextId(db, "SOS"),
    owner_id: ownerId,
    status,
    location,
    suggested_unit_id: suggested?.id ?? null,
    assigned_unit_id: null,
    simulated_dispatch: true,
    user_message: message,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  db.sos.unshift(row);
  notify(db, ownerId, "Emergency report saved", message, {
    event_key: `sos.created.owner:${row.id}`,
    kind: "sos_submitted",
    related_id: row.id,
  });
  notifyAuthorities(db, "A new emergency report has been submitted", `${row.id} — ${formatLocation(location)}`, {
    event_key: `sos.created.authority:${row.id}`,
    kind: "sos_submitted",
    related_id: row.id,
  });
  audit(db, ownerId, "sos.create", row.id, status);

  // Auto-assign nearest on-duty unit (in-app only).
  if (suggested && suggested.availability === "available" && location.latitude != null && location.longitude != null) {
    let etaNote = nearest ? `~${nearest.distance_km.toFixed(1)} km crow-flies` : "";
    if (suggested.last_latitude != null && suggested.last_longitude != null) {
      const eta = await osrmDrivingEtaMinutes(
        suggested.last_latitude,
        suggested.last_longitude,
        location.latitude,
        location.longitude,
      );
      if (eta != null) etaNote = `${etaNote}; OSRM ~${eta} min drive`.replace(/^; /, "");
    }
    applySosAssignment(db, "system-nearest", row, suggested, `Nearest on-duty auto-assign (${etaNote}). Not live CAD.`);
    row.user_message = `${message} Nearest patrol unit was assigned in-app (${etaNote || "distance unknown"}). This does not call 112.`;
    notify(db, ownerId, "Emergency report update", row.user_message, {
      event_key: `sos.auto_assign.owner:${row.id}`,
      kind: "sos_status",
      related_id: row.id,
    });
  } else if (suggested) {
    notify(db, suggested.member_user_id, "Emergency report near your unit", `${row.id} suggested — waiting for supervisor if not auto-assigned.`, {
      event_key: `sos.created.patrol:${row.id}:${suggested.id}`,
      kind: "sos_submitted",
      related_id: row.id,
    });
  }

  await save(db);
  return row;
}

export async function listSos(role: Role, userId: string): Promise<SosAlert[]> {
  const db = await load();
  if (role === "public") return db.sos.filter((s) => s.owner_id === userId);
  if (role === "municipal") return [];
  if (role === "patrol") {
    const mine = db.units.filter((u) => u.member_user_id === userId).map((u) => u.id);
    return db.sos.filter((s) => (s.assigned_unit_id && mine.includes(s.assigned_unit_id)) || (s.suggested_unit_id && mine.includes(s.suggested_unit_id)));
  }
  return db.sos;
}

function applySosAssignment(db: Db, actorId: string, alert: SosAlert, unit: PatrolUnit, instruction: string): PatrolTask {
  if (unit.availability === "unavailable") throw new Error("That unit is unavailable.");
  if (alert.status === "location_unavailable" || alert.status === "notification_failed" || alert.status === "created") {
    if (alert.status === "notification_failed" || alert.status === "created") {
      alert.status = moveSos(alert.status, "notification_attempted");
    } else {
      alert.status = moveSos("location_unavailable", "notification_attempted");
    }
  }
  if (alert.status === "escalated") alert.status = moveSos("escalated", "acknowledged");
  if (alert.status === "notification_attempted") alert.status = moveSos("notification_attempted", "acknowledged");
  if (alert.status !== "unit_assigned") alert.status = moveSos(alert.status, "unit_assigned");
  alert.assigned_unit_id = unit.id;
  alert.suggested_unit_id = alert.suggested_unit_id || unit.id;
  alert.updated_at = new Date().toISOString();
  unit.availability = "assigned";
  const task: PatrolTask = {
    id: nextId(db, "TSK"),
    type: "Respond to SOS",
    status: "notified",
    unit_id: unit.id,
    district: alert.location.district,
    latitude: alert.location.latitude,
    longitude: alert.location.longitude,
    instruction: instruction.slice(0, 300),
    sos_id: alert.id,
    report_id: null,
    history: [
      { at: new Date().toISOString(), by: actorId, status: "created", note: "created" },
      { at: new Date().toISOString(), by: actorId, status: "notified", note: instruction.slice(0, 120) },
    ],
    created_at: new Date().toISOString(),
  };
  db.tasks.unshift(task);
  notify(db, unit.member_user_id, "New assignment", `${task.id} — Respond to emergency report ${alert.id}.`, {
    event_key: `sos.assign.patrol:${alert.id}:${unit.id}`,
    kind: "assignment",
    related_id: alert.id,
  });
  notify(db, alert.owner_id, "Emergency report update", `${alert.id} has been assigned in SurakshaSetu. A patrol on the road has not been confirmed.`, {
    event_key: `sos.assign.owner:${alert.id}:${unit.id}`,
    kind: "sos_status",
    related_id: alert.id,
  });
  audit(db, actorId, "sos.assign", alert.id, unit.id);
  return task;
}

export async function assignSos(actor: { id: string; role: Role }, sosId: string, unitId: string) {
  if (!canCommandPatrol(actor.role)) throw new Error("Only a supervisor can assign a patrol unit.");
  const db = await load();
  const alert = db.sos.find((s) => s.id === sosId);
  const unit = db.units.find((u) => u.id === unitId);
  if (!alert || !unit) throw new Error("Alert or unit not found.");
  const task = applySosAssignment(db, actor.id, alert, unit, "Assigned in SurakshaSetu. This is not a live radio dispatch.");
  await save(db);
  return { alert, task };
}

export async function advanceSos(actor: { id: string; role: Role }, sosId: string, to: SosStatus) {
  const db = await load();
  const alert = db.sos.find((s) => s.id === sosId);
  if (!alert) throw new Error("Alert not found.");
  const patrolOwns = db.units.some((u) => u.member_user_id === actor.id && u.id === alert.assigned_unit_id);
  if (actor.role === "patrol" && !patrolOwns) throw new Error("This alert is not assigned to you.");
  // Reviewers may acknowledge/resolve in-app SOS; assignment stays supervisor-only via assignSos.
  if (actor.role !== "patrol" && !canCommandPatrol(actor.role) && !canReviewIncidents(actor.role)) {
    throw new Error("Not allowed.");
  }
  if (canReviewIncidents(actor.role) && !canCommandPatrol(actor.role) && !["acknowledged", "resolved", "cancelled"].includes(to)) {
    throw new Error("Reviewers may acknowledge, resolve, or cancel SOS alerts only.");
  }
  alert.status = moveSos(alert.status, to);
  alert.updated_at = new Date().toISOString();
  if (to === "resolved" && alert.assigned_unit_id) {
    const unit = db.units.find((u) => u.id === alert.assigned_unit_id);
    if (unit) unit.availability = "available";
  }
  audit(db, actor.id, "sos.status", sosId, to);
  notify(db, alert.owner_id, "Emergency report update", `${sosId} is now ${to.replaceAll("_", " ")}.`, {
    event_key: `sos.status:${sosId}:${to}`,
    kind: "sos_status",
    related_id: sosId,
  });
  await save(db);
  return alert;
}

export async function listUnits(): Promise<PatrolUnit[]> {
  return (await load()).units;
}

export async function setUnitAvailability(
  actor: { id: string; role: Role },
  unitId: string,
  availability: PatrolUnit["availability"],
  position?: { lat?: number | null; lon?: number | null },
) {
  const db = await load();
  const unit = db.units.find((u) => u.id === unitId);
  if (!unit) throw new Error("Unit not found.");
  const self = actor.role === "patrol" && unit.member_user_id === actor.id;
  if (!self && !canCommandPatrol(actor.role)) throw new Error("Not allowed to change this unit.");
  unit.availability = availability;
  const lat = position?.lat;
  const lon = position?.lon;
  if (typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon)) {
    unit.last_latitude = lat;
    unit.last_longitude = lon;
    unit.last_location_at = new Date().toISOString();
    unit.location_status = availability === "unavailable" ? "depot" : "duty";
    unit.location_note = "Last known position from patrol duty start (device GPS).";
  }
  audit(db, actor.id, "unit.availability", unitId, availability);
  await save(db);
  return unit;
}

export async function createTask(actor: { id: string; role: Role }, input: { type: string; unit_id: string; instruction: string; district: string | null; latitude: number | null; longitude: number | null; report_id: string | null }) {
  if (!canCommandPatrol(actor.role)) throw new Error("Only a supervisor can create patrol tasks.");
  const db = await load();
  const unit = db.units.find((u) => u.id === input.unit_id);
  if (!unit) throw new Error("Unit not found.");
  const task: PatrolTask = {
    id: nextId(db, "TSK"),
    type: input.type,
    status: "notified",
    unit_id: unit.id,
    district: input.district,
    latitude: input.latitude,
    longitude: input.longitude,
    instruction: input.instruction.slice(0, 300),
    sos_id: null,
    report_id: input.report_id,
    history: [
      { at: new Date().toISOString(), by: actor.id, status: "created", note: "created" },
      { at: new Date().toISOString(), by: actor.id, status: "notified", note: "notified" },
    ],
    created_at: new Date().toISOString(),
  };
  unit.availability = "assigned";
  db.tasks.unshift(task);
  notify(db, unit.member_user_id, "New task assigned", `${task.id} — ${task.type}.`, {
    event_key: `task.created:${task.id}`,
    kind: "assignment",
    related_id: task.id,
  });
  audit(db, actor.id, "task.create", task.id, task.type);
  await save(db);
  return task;
}

export async function listTasks(role: Role, userId: string): Promise<PatrolTask[]> {
  const db = await load();
  if (role === "municipal" || role === "public") return [];
  if (role === "patrol") {
    const mine = db.units.filter((u) => u.member_user_id === userId).map((u) => u.id);
    return db.tasks.filter((t) => t.unit_id && mine.includes(t.unit_id));
  }
  return db.tasks;
}

export async function advanceTask(actor: { id: string; role: Role }, taskId: string, to: TaskStatus, note: string) {
  const db = await load();
  const task = db.tasks.find((t) => t.id === taskId);
  if (!task) throw new Error("Task not found.");
  const unit = db.units.find((u) => u.id === task.unit_id);
  const self = actor.role === "patrol" && unit?.member_user_id === actor.id;
  if (!self && !canCommandPatrol(actor.role)) throw new Error("Not allowed to update this task.");
  if (actor.role === "patrol" && ["reassigned", "cancelled", "escalated"].includes(to)) {
    throw new Error("A patrol account cannot reassign or cancel.");
  }
  const previousUnit = task.unit_id;
  task.status = moveTask(task.status, to);
  task.history.unshift({ at: new Date().toISOString(), by: actor.id, status: to, note: note.slice(0, 200) });
  if ((to === "completed" || to === "cancelled" || to === "declined") && unit) unit.availability = "available";
  if (to === "unavailable" && unit) unit.availability = "unavailable";
  audit(db, actor.id, "task.status", taskId, `${previousUnit || ""} ${to}`);
  await save(db);
  return task;
}

export async function reassignTask(actor: { id: string; role: Role }, taskId: string, unitId: string) {
  if (!canCommandPatrol(actor.role)) throw new Error("Only a supervisor can reassign.");
  const db = await load();
  const task = db.tasks.find((t) => t.id === taskId);
  const unit = db.units.find((u) => u.id === unitId);
  if (!task || !unit) throw new Error("Task or unit not found.");
  const previous = db.units.find((u) => u.id === task.unit_id);
  if (task.status !== "reassigned") task.status = moveTask(task.status, "reassigned");
  task.status = moveTask("reassigned", "unit_selected");
  task.status = moveTask(task.status, "notified");
  task.unit_id = unit.id;
  task.history.unshift({ at: new Date().toISOString(), by: actor.id, status: "notified", note: `Reassigned from ${previous?.id || "none"} to ${unit.id}` });
  if (previous) previous.availability = "available";
  unit.availability = "assigned";
  notify(db, unit.member_user_id, "Task reassigned", `${task.id} is now assigned to you.`, {
    event_key: `task.reassign:${taskId}:${unit.id}`,
    kind: "assignment",
    related_id: taskId,
  });
  audit(db, actor.id, "task.reassign", taskId, unit.id);
  await save(db);
  return task;
}

export async function createLight(ownerId: string, input: { fault: string; description?: string; lat: number | null; lon: number | null }): Promise<StreetlightReport> {
  const db = await load();
  const row: StreetlightReport = {
    id: nextId(db, "LGT"),
    owner_id: ownerId,
    fault: input.fault,
    description: (input.description || "").slice(0, 500),
    location: matchDistrict(input.lat, input.lon, districtPoints()),
    status: "reported",
    rejection_reason: null,
    simulated_referral: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  db.lights.unshift(row);
  notify(db, ownerId, "Streetlight report", `${row.id} is recorded. A municipality has not been contacted yet.`, {
    event_key: `light.created.owner:${row.id}`,
    kind: "streetlight",
    related_id: row.id,
  });
  notifyAuthorities(db, "Streetlight report", row.id, {
    event_key: `light.created.authority:${row.id}`,
    kind: "streetlight",
    related_id: row.id,
  });
  audit(db, ownerId, "light.create", row.id, input.fault);
  await save(db);
  return row;
}

export async function listLights(role: Role, userId: string): Promise<StreetlightReport[]> {
  const db = await load();
  if (role === "public") return db.lights.filter((l) => l.owner_id === userId);
  if (role === "patrol") return [];
  if (canManageLights(role)) return db.lights;
  return [];
}

export async function advanceLight(actor: { id: string; role: Role }, id: string, to: LightStatus, reason?: string) {
  const db = await load();
  const row = db.lights.find((l) => l.id === id);
  if (!row) throw new Error("Streetlight report not found.");
  const policeStep = to === "under_review" || to === "forwarded" || to === "awaiting_verification" || to === "verified_closed";
  const civicStep = ["accepted", "rejected", "work_assigned", "repair_in_progress", "repair_completed"].includes(to);
  if (policeStep && !canVerifyRepair(actor.role) && !(to === "under_review" || to === "forwarded")) {
    throw new Error("Not allowed to verify this repair.");
  }
  if ((to === "under_review" || to === "forwarded") && !canReviewIncidents(actor.role)) {
    throw new Error("Only police review can forward a streetlight report.");
  }
  if (civicStep && actor.role !== "municipal" && !canReviewIncidents(actor.role)) {
    throw new Error("Only municipal staff or an authority account can update repair work.");
  }
  if ((to === "awaiting_verification" || to === "verified_closed") && !canVerifyRepair(actor.role)) {
    throw new Error("Only police review can close a repair.");
  }
  row.status = moveLight(row.status, to);
  if (to === "rejected") row.rejection_reason = (reason || "No reason recorded").slice(0, 300);
  row.updated_at = new Date().toISOString();
  if (to === "forwarded") {
    notify(db, "u-municipal", "Referral", `${row.id} was forwarded inside this demo. No external municipal system was called.`, {
      event_key: `light.forwarded:${row.id}`,
      kind: "streetlight",
      related_id: row.id,
    });
  }
  notify(db, row.owner_id, "Streetlight update", `${row.id} is now ${to.replaceAll("_", " ")}.`, {
    event_key: `light.status:${id}:${to}`,
    kind: "streetlight",
    related_id: id,
  });
  audit(db, actor.id, "light.status", id, to);
  await save(db);
  return row;
}

export async function reportLightToPolice(actor: { id: string; role: Role }, id: string) {
  if (actor.role !== "municipal" && actor.role !== "admin") {
    throw new Error("Only municipal staff can report a finished repair to the authority.");
  }
  const db = await load();
  const row = db.lights.find((l) => l.id === id);
  if (!row) throw new Error("Streetlight report not found.");
  if (row.status === "rejected" || row.status === "verified_closed") throw new Error("This complaint is already closed.");
  if (row.status === "awaiting_verification") throw new Error("This complaint is already with the authority.");
  row.status = "awaiting_verification";
  row.updated_at = new Date().toISOString();
  const note = `${row.id} was marked repaired and placed in the authority inbox. No live police unit was contacted.`;
  notify(db, row.owner_id, "Streetlight update", note, {
    event_key: `light.report_to_police.owner:${id}`,
    kind: "streetlight",
    related_id: id,
  });
  notifyAuthorities(db, "Streetlight repair reported", note, {
    event_key: `light.report_to_police.authority:${id}`,
    kind: "streetlight",
    related_id: id,
  });
  audit(db, actor.id, "light.report_to_police", id, "awaiting_verification");
  await save(db);
  return row;
}

export async function listNotices(userId: string): Promise<Notice[]> {
  return (await load()).notices.filter((n) => n.user_id === userId);
}

export async function unreadNoticeCount(userId: string): Promise<number> {
  return (await load()).notices.filter((n) => n.user_id === userId && !n.read).length;
}

export async function markNoticeRead(userId: string, noticeId: string): Promise<Notice> {
  const db = await load();
  const row = db.notices.find((n) => n.id === noticeId && n.user_id === userId);
  if (!row) throw new Error("Notification not found.");
  row.read = true;
  row.status = "read";
  row.read_at = new Date().toISOString();
  await save(db);
  return row;
}

export async function markAllNoticesRead(userId: string): Promise<{ updated: number }> {
  const db = await load();
  const now = new Date().toISOString();
  let updated = 0;
  for (const row of db.notices) {
    if (row.user_id !== userId || row.read) continue;
    row.read = true;
    row.status = "read";
    row.read_at = now;
    updated += 1;
  }
  await save(db);
  return { updated };
}

function canAccessReport(actor: { id: string; role: Role }, report: IncidentReport): boolean {
  if (report.owner_id === actor.id) return true;
  if (canReviewIncidents(actor.role)) return true;
  return false;
}

export async function listMessages(actor: { id: string; role: Role }, reportId: string): Promise<ReportMessage[]> {
  const db = await load();
  const report = db.reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found.");
  if (!canAccessReport(actor, report)) throw new Error("Not allowed to view this conversation.");
  return db.messages.filter((m) => m.report_id === reportId).sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function postMessage(actor: { id: string; role: Role }, reportId: string, body: string): Promise<ReportMessage> {
  const text = (body || "").trim();
  if (text.length < 1) throw new Error("Message body is required.");
  if (text.length > 1000) throw new Error("Message is too long.");
  const db = await load();
  const report = db.reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found.");
  if (!canAccessReport(actor, report)) throw new Error("Not allowed to message on this report.");
  const row: ReportMessage = {
    id: nextId(db, "MSG"),
    report_id: reportId,
    sender_id: actor.id,
    sender_role: actor.role,
    body: text,
    created_at: new Date().toISOString(),
    read_by: [actor.id],
  };
  db.messages.unshift(row);
  const recipients = new Set<string>();
  if (actor.id !== report.owner_id) recipients.add(report.owner_id);
  if (actor.role === "public") {
    for (const id of authorityReviewerIds()) recipients.add(id);
  }
  for (const uid of recipients) {
    notify(db, uid, "You have a new message", `${reportId}: ${text.slice(0, 120)}`, {
      event_key: `message:${row.id}:${uid}`,
      kind: "message",
      related_id: reportId,
    });
  }
  audit(db, actor.id, "message.create", row.id, reportId);
  await save(db);
  return row;
}

export async function markMessagesRead(actor: { id: string; role: Role }, reportId: string): Promise<{ updated: number }> {
  const db = await load();
  const report = db.reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found.");
  if (!canAccessReport(actor, report)) throw new Error("Not allowed.");
  let updated = 0;
  for (const msg of db.messages) {
    if (msg.report_id !== reportId) continue;
    if (msg.read_by.includes(actor.id)) continue;
    msg.read_by.push(actor.id);
    updated += 1;
  }
  await save(db);
  return { updated };
}

export async function listRiskSubscriptions(userId: string): Promise<RiskSubscription[]> {
  return (await load()).risk_subscriptions.filter((s) => s.user_id === userId);
}

export async function upsertRiskSubscription(userId: string, area: string): Promise<RiskSubscription> {
  const label = area.trim();
  if (label.length < 2) throw new Error("Choose an area or district to subscribe.");
  const db = await load();
  const existing = db.risk_subscriptions.find(
    (s) => s.user_id === userId && s.area.toLowerCase() === label.toLowerCase(),
  );
  if (existing) return existing;
  const row: RiskSubscription = {
    id: nextId(db, "SUB"),
    user_id: userId,
    area: label,
    created_at: new Date().toISOString(),
  };
  db.risk_subscriptions.unshift(row);
  audit(db, userId, "risk_subscription.create", row.id, label);
  await save(db);
  return row;
}

export async function removeRiskSubscription(userId: string, subscriptionId: string): Promise<{ ok: true }> {
  const db = await load();
  const idx = db.risk_subscriptions.findIndex((s) => s.id === subscriptionId && s.user_id === userId);
  if (idx < 0) throw new Error("Subscription not found.");
  const [removed] = db.risk_subscriptions.splice(idx, 1);
  audit(db, userId, "risk_subscription.remove", removed.id, removed.area);
  await save(db);
  return { ok: true };
}

/** After Module 1 completes, create idempotent Risk Alert notices for authorities + subscribers. */
export async function syncRiskAlertNoticesFromAnalysis(): Promise<{ created: number }> {
  const alertsPath = path.join(process.cwd(), "..", "Module1_Analysis", "output", "alerts.json");
  if (!existsSync(alertsPath)) return { created: 0 };
  let alerts: { alert_id: string; area?: string; district?: string; risk_level?: string; report_count?: number; reason?: string }[] = [];
  try {
    const raw = JSON.parse(readFileSync(alertsPath, "utf8"));
    alerts = Array.isArray(raw) ? raw : [];
  } catch {
    return { created: 0 };
  }
  const db = await load();
  let created = 0;
  for (const alert of alerts) {
    if (!alert.alert_id) continue;
    const area = alert.area || alert.district || "Unnamed area";
    const body = `${alert.alert_id} · ${area} · ${alert.risk_level || "—"} · ${alert.report_count ?? "—"} reports. ${alert.reason || ""}`.trim();
    const before = db.notices.length;
    notifyAuthorities(db, "A new safety alert is available", body, {
      event_key: `risk_alert.authority:${alert.alert_id}`,
      kind: "risk_alert",
      related_id: alert.alert_id,
    });
    const areaKey = area.toLowerCase();
    for (const sub of db.risk_subscriptions) {
      if (sub.area.toLowerCase() !== areaKey && !areaKey.includes(sub.area.toLowerCase())) continue;
      notify(db, sub.user_id, "A new safety alert is available for your area", body, {
        event_key: `risk_alert.sub:${alert.alert_id}:${sub.user_id}`,
        kind: "risk_alert",
        related_id: alert.alert_id,
      });
    }
    if (db.notices.length > before) created += db.notices.length - before;
  }
  await save(db);
  return { created };
}

export async function listAudit(role: Role, limit = 100): Promise<Audit[]> {
  if (role !== "admin" && role !== "supervisor") return [];
  return (await load()).audit.slice(0, Math.min(Math.max(limit, 1), 2000));
}

export async function listSosForExport(role: Role): Promise<SosAlert[]> {
  if (!canReviewIncidents(role)) return [];
  return (await load()).sos;
}

export async function listTasksForExport(role: Role): Promise<PatrolTask[]> {
  if (!canCommandPatrol(role) && !canReviewIncidents(role)) return [];
  return (await load()).tasks;
}

export async function listLightsForExport(role: Role): Promise<StreetlightReport[]> {
  if (!canManageLights(role)) return [];
  return (await load()).lights;
}

export async function overview() {
  const db = await load();
  return {
    active_sos: db.sos.filter((s) => !["resolved", "cancelled"].includes(s.status)).length,
    unacknowledged_sos: db.sos.filter((s) => ["created", "notification_attempted", "location_unavailable", "notification_failed"].includes(s.status)).length,
    reports_waiting: db.reports.filter((r) => r.status === "submitted").length,
    units_available: db.units.filter((u) => u.availability === "available").length,
    units_assigned: db.units.filter((u) => u.availability === "assigned").length,
    open_lights: db.lights.filter((l) => !["verified_closed", "rejected"].includes(l.status)).length,
    lights_waiting_civic: db.lights.filter((l) => l.status === "forwarded").length,
    simulated: true,
  };
}

export async function createUnit(
  actor: { id: string; role: Role },
  input: {
    id?: string;
    name: string;
    district: string;
    member_user_id: string;
    last_latitude?: number | null;
    last_longitude?: number | null;
  },
): Promise<PatrolUnit> {
  if (actor.role !== "admin") throw new Error("Only an admin can create patrol units.");
  const db = await load();
  const id = (input.id || `unit-${input.district.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom"}`).slice(0, 64);
  if (db.units.some((u) => u.id === id)) throw new Error("A unit with that id already exists.");
  const lat = input.last_latitude ?? null;
  const lon = input.last_longitude ?? null;
  const unit: PatrolUnit = {
    id,
    name: input.name.slice(0, 120),
    district: input.district.slice(0, 80),
    member_user_id: input.member_user_id,
    availability: "available",
    simulated: true,
    location_status: lat != null && lon != null ? "depot" : "unavailable",
    location_note: lat != null && lon != null ? "Depot position set by admin." : "No depot coordinates yet.",
    last_latitude: lat,
    last_longitude: lon,
    last_location_at: lat != null && lon != null ? new Date().toISOString() : null,
  };
  db.units.push(unit);
  audit(db, actor.id, "unit.create", unit.id, unit.name);
  await save(db);
  return unit;
}

export async function updateUnit(
  actor: { id: string; role: Role },
  unitId: string,
  patch: {
    name?: string;
    district?: string;
    member_user_id?: string;
    last_latitude?: number | null;
    last_longitude?: number | null;
    availability?: PatrolUnit["availability"];
  },
): Promise<PatrolUnit> {
  if (actor.role !== "admin" && !canCommandPatrol(actor.role)) throw new Error("Not allowed to update units.");
  if (actor.role !== "admin" && (patch.name || patch.district || patch.member_user_id)) {
    throw new Error("Only an admin can edit unit identity.");
  }
  const db = await load();
  const unit = db.units.find((u) => u.id === unitId);
  if (!unit) throw new Error("Unit not found.");
  if (patch.name) unit.name = patch.name.slice(0, 120);
  if (patch.district) unit.district = patch.district.slice(0, 80);
  if (patch.member_user_id) unit.member_user_id = patch.member_user_id;
  if (patch.availability) unit.availability = patch.availability;
  if (patch.last_latitude !== undefined || patch.last_longitude !== undefined) {
    unit.last_latitude = patch.last_latitude ?? unit.last_latitude;
    unit.last_longitude = patch.last_longitude ?? unit.last_longitude;
    if (unit.last_latitude != null && unit.last_longitude != null) {
      unit.last_location_at = new Date().toISOString();
      unit.location_status = "depot";
      unit.location_note = "Depot/duty position updated by authority.";
    }
  }
  audit(db, actor.id, "unit.update", unitId, JSON.stringify(Object.keys(patch)));
  await save(db);
  return unit;
}

export async function resetOpsStore(actor: { id: string; role: Role }) {
  if (actor.role !== "admin") throw new Error("Only an admin can reset the operational store.");
  const { resetDurableToSeed } = await import("./persist");
  return resetDurableToSeed(actor.id);
}

export async function platformMode() {
  return {
    demo_auth: process.env.SURAKSHA_DEMO_AUTH !== "0",
    pg_store: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() && process.env.SURAKSHA_PG_STORE !== "0"),
    rate_limit_memory:
      process.env.SURAKSHA_RATE_LIMIT === "memory" ||
      process.env.SURAKSHA_DEMO_AUTH === "1" ||
      process.env.SURAKSHA_NOTIFY === "mock" ||
      Boolean(process.env.SURAKSHA_STORE),
  };
}
