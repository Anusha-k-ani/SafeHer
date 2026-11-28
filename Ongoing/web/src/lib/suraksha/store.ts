import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from "fs";
import { INCIDENT_CATEGORIES } from "./domain";
import { enrichPlace } from "./geocode";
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
  location_status: "unavailable";
  location_note: string;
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

type Db = {
  reports: IncidentReport[];
  sos: SosAlert[];
  units: PatrolUnit[];
  tasks: PatrolTask[];
  lights: StreetlightReport[];
  notices: Notice[];
  messages: ReportMessage[];
  risk_subscriptions: RiskSubscription[];
  audit: Audit[];
  client_keys: string[];
  seq: number;
};

function filePath(): string {
  if (process.env.SURAKSHA_STORE) return process.env.SURAKSHA_STORE;
  // Vercel serverless FS is ephemeral; /tmp is writable within an instance.
  if (process.env.VERCEL) return path.join("/tmp", "suraksha-store.json");
  return path.join(process.cwd(), "data", "suraksha-store.json");
}

function empty(): Db {
  return {
    reports: [],
    sos: [],
    units: [
      {
        id: "unit-demo-kalaburagi",
        name: "Demo patrol unit",
        district: "Kalaburagi",
        member_user_id: "u-patrol",
        availability: "available",
        simulated: true,
        location_status: "unavailable",
        location_note: "Simulated unit for the presentation. No live GPS position is stored.",
      },
    ],
    tasks: [],
    lights: [],
    notices: [],
    messages: [],
    risk_subscriptions: [],
    audit: [],
    client_keys: [],
    seq: 1,
  };
}

function normalizeNotice(row: Partial<Notice> & { id: string; user_id: string; title: string; body: string }): Notice {
  const read = Boolean(row.read);
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    body: row.body,
    delivery: "in_app_only",
    status: row.status || (read ? "read" : "delivered"),
    kind: row.kind || "general",
    event_key: row.event_key || `legacy:${row.id}`,
    related_id: row.related_id ?? null,
    created_at: row.created_at || new Date().toISOString(),
    read,
    read_at: row.read_at ?? (read ? row.created_at || null : null),
  };
}

function load(): Db {
  const file = filePath();
  if (!existsSync(file)) return empty();
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<Db>;
    if (!parsed || !Array.isArray(parsed.reports)) return empty();
    const base = empty();
    return {
      ...base,
      ...parsed,
      reports: parsed.reports.map((row) => ({
        ...row,
        flag_reason: row.flag_reason ?? null,
        client_id: row.client_id ?? null,
        review_history: Array.isArray(row.review_history) ? row.review_history : [],
      })),
      notices: Array.isArray(parsed.notices) ? parsed.notices.map((n) => normalizeNotice(n as Notice)) : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      risk_subscriptions: Array.isArray(parsed.risk_subscriptions) ? parsed.risk_subscriptions : [],
      client_keys: Array.isArray(parsed.client_keys) ? parsed.client_keys : [],
    };
  } catch {
    throw new Error("Operational store could not be read. Check suraksha-store.json.");
  }
}

function save(db: Db) {
  const file = filePath();
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(db, null, 2));
  renameSync(tmp, file);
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
  const db = load();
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
  save(db);
  return row;
}

export function listReports(role: Role, userId: string): IncidentReport[] {
  const db = load();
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

export function reviewReport(actor: { id: string; role: Role }, id: string, status: IncidentStatus, reason?: string) {
  if (!canReviewIncidents(actor.role)) throw new Error("Not allowed to review incidents.");
  const db = load();
  const row = db.reports.find((r) => r.id === id);
  if (!row) throw new Error("Report not found.");
  if (!Array.isArray(row.review_history)) row.review_history = [];
  const allowed: Record<IncidentStatus, IncidentStatus[]> = {
    submitted: ["under_review", "flagged"],
    under_review: ["verified", "flagged"],
    verified: [],
    flagged: ["under_review"],
  };
  if (!allowed[row.status].includes(status)) throw new Error(`Cannot move from ${row.status} to ${status}`);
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
  save(db);
  return row;
}

export async function createSos(ownerId: string, lat: number | null, lon: number | null): Promise<SosAlert> {
  const db = load();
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
  if (recent) return recent;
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
  const unit = db.units.find((u) => u.availability === "available" && u.district === location.district) || null;
  const row: SosAlert = {
    id: nextId(db, "SOS"),
    owner_id: ownerId,
    status,
    location,
    suggested_unit_id: unit?.id ?? null,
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
  if (unit) {
    notify(db, unit.member_user_id, "Emergency report in your district", `${row.id} is waiting for assignment.`, {
      event_key: `sos.created.patrol:${row.id}:${unit.id}`,
      kind: "sos_submitted",
      related_id: row.id,
    });
  }
  audit(db, ownerId, "sos.create", row.id, status);
  save(db);
  return row;
}

export function listSos(role: Role, userId: string): SosAlert[] {
  const db = load();
  if (role === "public") return db.sos.filter((s) => s.owner_id === userId);
  if (role === "municipal") return [];
  if (role === "patrol") {
    const mine = db.units.filter((u) => u.member_user_id === userId).map((u) => u.id);
    return db.sos.filter((s) => (s.assigned_unit_id && mine.includes(s.assigned_unit_id)) || (s.suggested_unit_id && mine.includes(s.suggested_unit_id)));
  }
  return db.sos;
}

export function assignSos(actor: { id: string; role: Role }, sosId: string, unitId: string) {
  if (!canCommandPatrol(actor.role)) throw new Error("Only a supervisor can assign a patrol unit.");
  const db = load();
  const alert = db.sos.find((s) => s.id === sosId);
  const unit = db.units.find((u) => u.id === unitId);
  if (!alert || !unit) throw new Error("Alert or unit not found.");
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
  alert.status = moveSos(alert.status, "unit_assigned");
  alert.assigned_unit_id = unit.id;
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
    instruction: "Assigned in SurakshaSetu. This is not a live radio dispatch.",
    sos_id: alert.id,
    report_id: null,
    history: [{ at: new Date().toISOString(), by: actor.id, status: "notified", note: "Supervisor assignment" }],
    created_at: new Date().toISOString(),
  };
  task.history.unshift({ at: task.created_at, by: actor.id, status: "created", note: "created" });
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
  audit(db, actor.id, "sos.assign", alert.id, unit.id);
  save(db);
  return { alert, task };
}

export function advanceSos(actor: { id: string; role: Role }, sosId: string, to: SosStatus) {
  const db = load();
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
  save(db);
  return alert;
}

export function listUnits(): PatrolUnit[] {
  return load().units;
}

export function setUnitAvailability(actor: { id: string; role: Role }, unitId: string, availability: PatrolUnit["availability"]) {
  const db = load();
  const unit = db.units.find((u) => u.id === unitId);
  if (!unit) throw new Error("Unit not found.");
  const self = actor.role === "patrol" && unit.member_user_id === actor.id;
  if (!self && !canCommandPatrol(actor.role)) throw new Error("Not allowed to change this unit.");
  unit.availability = availability;
  audit(db, actor.id, "unit.availability", unitId, availability);
  save(db);
  return unit;
}

export function createTask(actor: { id: string; role: Role }, input: { type: string; unit_id: string; instruction: string; district: string | null; latitude: number | null; longitude: number | null; report_id: string | null }) {
  if (!canCommandPatrol(actor.role)) throw new Error("Only a supervisor can create patrol tasks.");
  const db = load();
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
  save(db);
  return task;
}

export function listTasks(role: Role, userId: string): PatrolTask[] {
  const db = load();
  if (role === "municipal" || role === "public") return [];
  if (role === "patrol") {
    const mine = db.units.filter((u) => u.member_user_id === userId).map((u) => u.id);
    return db.tasks.filter((t) => t.unit_id && mine.includes(t.unit_id));
  }
  return db.tasks;
}

export function advanceTask(actor: { id: string; role: Role }, taskId: string, to: TaskStatus, note: string) {
  const db = load();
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
  save(db);
  return task;
}

export function reassignTask(actor: { id: string; role: Role }, taskId: string, unitId: string) {
  if (!canCommandPatrol(actor.role)) throw new Error("Only a supervisor can reassign.");
  const db = load();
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
  save(db);
  return task;
}

export function createLight(ownerId: string, input: { fault: string; description?: string; lat: number | null; lon: number | null }): StreetlightReport {
  const db = load();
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
  save(db);
  return row;
}

export function listLights(role: Role, userId: string): StreetlightReport[] {
  const db = load();
  if (role === "public") return db.lights.filter((l) => l.owner_id === userId);
  if (role === "patrol") return [];
  if (canManageLights(role)) return db.lights;
  return [];
}

export function advanceLight(actor: { id: string; role: Role }, id: string, to: LightStatus, reason?: string) {
  const db = load();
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
  save(db);
  return row;
}

export function reportLightToPolice(actor: { id: string; role: Role }, id: string) {
  if (actor.role !== "municipal" && actor.role !== "admin") {
    throw new Error("Only municipal staff can report a finished repair to the authority.");
  }
  const db = load();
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
  save(db);
  return row;
}

export function listNotices(userId: string): Notice[] {
  return load().notices.filter((n) => n.user_id === userId);
}

export function unreadNoticeCount(userId: string): number {
  return load().notices.filter((n) => n.user_id === userId && !n.read).length;
}

export function markNoticeRead(userId: string, noticeId: string): Notice {
  const db = load();
  const row = db.notices.find((n) => n.id === noticeId && n.user_id === userId);
  if (!row) throw new Error("Notification not found.");
  row.read = true;
  row.status = "read";
  row.read_at = new Date().toISOString();
  save(db);
  return row;
}

export function markAllNoticesRead(userId: string): { updated: number } {
  const db = load();
  const now = new Date().toISOString();
  let updated = 0;
  for (const row of db.notices) {
    if (row.user_id !== userId || row.read) continue;
    row.read = true;
    row.status = "read";
    row.read_at = now;
    updated += 1;
  }
  save(db);
  return { updated };
}

function canAccessReport(actor: { id: string; role: Role }, report: IncidentReport): boolean {
  if (report.owner_id === actor.id) return true;
  if (canReviewIncidents(actor.role)) return true;
  return false;
}

export function listMessages(actor: { id: string; role: Role }, reportId: string): ReportMessage[] {
  const db = load();
  const report = db.reports.find((r) => r.id === reportId);
  if (!report) throw new Error("Report not found.");
  if (!canAccessReport(actor, report)) throw new Error("Not allowed to view this conversation.");
  return db.messages.filter((m) => m.report_id === reportId).sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export function postMessage(actor: { id: string; role: Role }, reportId: string, body: string): ReportMessage {
  const text = (body || "").trim();
  if (text.length < 1) throw new Error("Message body is required.");
  if (text.length > 1000) throw new Error("Message is too long.");
  const db = load();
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
  save(db);
  return row;
}

export function markMessagesRead(actor: { id: string; role: Role }, reportId: string): { updated: number } {
  const db = load();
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
  save(db);
  return { updated };
}

export function listRiskSubscriptions(userId: string): RiskSubscription[] {
  return load().risk_subscriptions.filter((s) => s.user_id === userId);
}

export function upsertRiskSubscription(userId: string, area: string): RiskSubscription {
  const label = area.trim();
  if (label.length < 2) throw new Error("Choose an area or district to subscribe.");
  const db = load();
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
  save(db);
  return row;
}

export function removeRiskSubscription(userId: string, subscriptionId: string): { ok: true } {
  const db = load();
  const idx = db.risk_subscriptions.findIndex((s) => s.id === subscriptionId && s.user_id === userId);
  if (idx < 0) throw new Error("Subscription not found.");
  const [removed] = db.risk_subscriptions.splice(idx, 1);
  audit(db, userId, "risk_subscription.remove", removed.id, removed.area);
  save(db);
  return { ok: true };
}

/** After Module 1 completes, create idempotent Risk Alert notices for authorities + subscribers. */
export function syncRiskAlertNoticesFromAnalysis(): { created: number } {
  const alertsPath = path.join(process.cwd(), "..", "Module1_Analysis", "output", "alerts.json");
  if (!existsSync(alertsPath)) return { created: 0 };
  let alerts: { alert_id: string; area?: string; district?: string; risk_level?: string; report_count?: number; reason?: string }[] = [];
  try {
    const raw = JSON.parse(readFileSync(alertsPath, "utf8"));
    alerts = Array.isArray(raw) ? raw : [];
  } catch {
    return { created: 0 };
  }
  const db = load();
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
  save(db);
  return { created };
}

export function listAudit(role: Role): Audit[] {
  if (role !== "admin" && role !== "supervisor") return [];
  return load().audit.slice(0, 100);
}

export function overview() {
  const db = load();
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
