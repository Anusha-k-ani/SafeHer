import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { createSupabaseServer } from "@/lib/supabase-server";

/* eslint-disable @typescript-eslint/no-explicit-any -- ops snapshot is shared with store.ts shapes */
export type SurakshaDb = {
  reports: any[];
  sos: any[];
  units: any[];
  tasks: any[];
  lights: any[];
  notices: any[];
  messages: any[];
  risk_subscriptions: any[];
  audit: any[];
  client_keys: string[];
  seq: number;
};

function filePath(): string {
  if (process.env.SURAKSHA_STORE) return process.env.SURAKSHA_STORE;
  if (process.env.VERCEL) return path.join("/tmp", "suraksha-store.json");
  return path.join(process.cwd(), "data", "suraksha-store.json");
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600_000).toISOString();
}

function loc(lat: number, lon: number, district: string, label: string) {
  return {
    latitude: lat,
    longitude: lon,
    district,
    street_id: null,
    street_name: null,
    locality: label,
    area: district,
    state: "Karnataka",
    display_name: `${label}, ${district}, Karnataka`,
    geocode_status: "partial" as const,
    match_status: "district_only" as const,
    note: "Demo seed location for booth / QA. Not a live GPS fix.",
  };
}

/** Fresh / reset ops snapshot with enough demo rows that every authority page has content. */
export function emptyDb(): SurakshaDb {
  const t0 = hoursAgo(1);
  const t2 = hoursAgo(2);
  const t6 = hoursAgo(6);
  const t12 = hoursAgo(12);
  const t24 = hoursAgo(24);
  const t48 = hoursAgo(48);
  const kal = loc(17.3293, 76.8372, "Kalaburagi", "Super Market Road");
  const sedam = loc(17.1772, 77.2865, "Kalaburagi", "Sedam Road");
  const station = loc(17.3115, 76.8241, "Kalaburagi", "Station Area");

  return {
    reports: [
      {
        id: "INC-0001",
        owner_id: "u-anu",
        category: "Verbal harassment / eve-teasing",
        when: "now",
        occurred_at: t2,
        description: "Demo: group of men verbally harassed a woman near the bus stop after dark.",
        location: kal,
        status: "submitted",
        flag_reason: null,
        client_id: null,
        simulated: false,
        created_at: t2,
        review_history: [{ at: t2, by: "u-anu", status: "submitted", note: "Citizen submitted this report." }],
      },
      {
        id: "INC-0002",
        owner_id: "u-citizen",
        category: "Stalking or being followed",
        when: "past",
        occurred_at: t12,
        description: "Demo: person followed from market to residential lane for several minutes.",
        location: sedam,
        status: "under_review",
        flag_reason: null,
        client_id: null,
        simulated: false,
        created_at: t12,
        review_history: [
          { at: t12, by: "u-citizen", status: "submitted", note: "Citizen submitted this report." },
          { at: t6, by: "u-reviewer", status: "under_review", note: "Reviewer started review." },
        ],
      },
      {
        id: "INC-0003",
        owner_id: "u-anu",
        category: "Threats or intimidation",
        when: "past",
        occurred_at: t48,
        description: "Demo: verified sample — threats near poorly lit stretch; used for hotspot demos.",
        location: station,
        status: "verified",
        flag_reason: null,
        client_id: null,
        simulated: false,
        created_at: t48,
        review_history: [
          { at: t48, by: "u-anu", status: "submitted", note: "Citizen submitted this report." },
          { at: t24, by: "u-reviewer", status: "under_review", note: "Review started." },
          { at: hoursAgo(20), by: "u-supervisor", status: "verified", note: "Verified for analysis inclusion." },
        ],
      },
      {
        id: "INC-0004",
        owner_id: "u-citizen",
        category: "Other incident",
        when: "past",
        occurred_at: t24,
        description: "Demo: flagged as duplicate / insufficient detail after review.",
        location: loc(17.301, 76.84, "Kalaburagi", "Ring Road"),
        status: "flagged",
        flag_reason: "Insufficient detail — ask citizen to clarify location and time.",
        client_id: null,
        simulated: false,
        created_at: t24,
        review_history: [
          { at: t24, by: "u-citizen", status: "submitted", note: "Citizen submitted this report." },
          { at: t12, by: "u-reviewer", status: "flagged", note: "Insufficient detail — ask citizen to clarify location and time." },
        ],
      },
    ],
    sos: [
      {
        id: "SOS-0001",
        owner_id: "u-anu",
        status: "created",
        location: kal,
        suggested_unit_id: "unit-demo-kalaburagi",
        assigned_unit_id: null,
        simulated_dispatch: true,
        user_message: "Demo SOS — needs acknowledgement. In-app only, not a 112 call.",
        created_at: t0,
        updated_at: t0,
      },
      {
        id: "SOS-0002",
        owner_id: "u-citizen",
        status: "unit_assigned",
        location: sedam,
        suggested_unit_id: "unit-demo-kalaburagi",
        assigned_unit_id: "unit-demo-kalaburagi",
        simulated_dispatch: true,
        user_message: "Demo SOS assigned to Kalaburagi unit.",
        created_at: t6,
        updated_at: t2,
      },
      {
        id: "SOS-0003",
        owner_id: "u-anu",
        status: "resolved",
        location: station,
        suggested_unit_id: "unit-demo-sedam",
        assigned_unit_id: "unit-demo-sedam",
        simulated_dispatch: true,
        user_message: "Demo SOS resolved after in-app patrol follow-up.",
        created_at: t48,
        updated_at: t24,
      },
    ],
    units: [
      {
        id: "unit-demo-kalaburagi",
        name: "Kalaburagi Central unit",
        district: "Kalaburagi",
        member_user_id: "u-patrol",
        availability: "assigned",
        simulated: true,
        location_status: "duty",
        location_note: "Demo unit on duty — Sedam Road sector.",
        last_latitude: 17.29156,
        last_longitude: 76.85506,
        last_location_at: t0,
      },
      {
        id: "unit-demo-sedam",
        name: "Sedam Road unit",
        district: "Kalaburagi",
        member_user_id: "u-patrol",
        availability: "available",
        simulated: true,
        location_status: "depot",
        location_note: "Demo depot near Sedam Road.",
        last_latitude: 17.1772,
        last_longitude: 77.2865,
        last_location_at: t2,
      },
      {
        id: "unit-demo-standby",
        name: "Standby unit (off duty)",
        district: "Kalaburagi",
        member_user_id: "u-patrol",
        availability: "unavailable",
        simulated: true,
        location_status: "unavailable",
        location_note: "Demo off-duty unit — not selectable for new SOS.",
        last_latitude: 17.3115,
        last_longitude: 76.8241,
        last_location_at: t24,
      },
    ],
    tasks: [
      {
        id: "TSK-0001",
        type: "Respond to in-app SOS",
        status: "responding",
        unit_id: "unit-demo-kalaburagi",
        district: "Kalaburagi",
        latitude: 17.1772,
        longitude: 77.2865,
        instruction: "Demo: respond to SOS-0002 near Sedam Road. In-app assignment only.",
        sos_id: "SOS-0002",
        report_id: null,
        history: [
          { at: t2, by: "u-patrol", status: "responding", note: "Patrol en route (demo)." },
          { at: t6, by: "u-supervisor", status: "notified", note: "Assigned after SOS acknowledgement." },
          { at: t6, by: "u-supervisor", status: "created", note: "created" },
        ],
        created_at: t6,
      },
      {
        id: "TSK-0002",
        type: "Patrol a specified road segment",
        status: "notified",
        unit_id: "unit-demo-sedam",
        district: "Kalaburagi",
        latitude: 17.3115,
        longitude: 76.8241,
        instruction: "Demo hotspot patrol — Station Area evening check.",
        sos_id: null,
        report_id: "INC-0003",
        history: [
          { at: hoursAgo(18), by: "u-supervisor", status: "notified", note: "Hotspot follow-up after verified report." },
          { at: hoursAgo(18), by: "u-supervisor", status: "created", note: "created" },
        ],
        created_at: hoursAgo(18),
      },
      {
        id: "TSK-0003",
        type: "Respond to in-app SOS",
        status: "completed",
        unit_id: "unit-demo-sedam",
        district: "Kalaburagi",
        latitude: 17.3115,
        longitude: 76.8241,
        instruction: "Demo: completed response for SOS-0003.",
        sos_id: "SOS-0003",
        report_id: null,
        history: [
          { at: t24, by: "u-patrol", status: "completed", note: "Demo closed on scene." },
          { at: hoursAgo(30), by: "u-patrol", status: "arrived", note: "Arrived." },
          { at: hoursAgo(36), by: "u-supervisor", status: "notified", note: "Assigned." },
        ],
        created_at: hoursAgo(40),
      },
    ],
    lights: [
      {
        id: "SLT-0001",
        owner_id: "u-citizen",
        fault: "Streetlight not working",
        description: "Demo: pole dark for three nights near Super Market Road.",
        location: kal,
        status: "reported",
        rejection_reason: null,
        simulated_referral: true,
        created_at: t6,
        updated_at: t6,
      },
      {
        id: "SLT-0002",
        owner_id: "u-anu",
        fault: "Streetlight flickering",
        description: "Demo: flickering cluster on Sedam Road stretch.",
        location: sedam,
        status: "repair_in_progress",
        rejection_reason: null,
        simulated_referral: true,
        created_at: t24,
        updated_at: t6,
      },
      {
        id: "SLT-0003",
        owner_id: "u-citizen",
        fault: "Poor illumination on a road segment",
        description: "Demo: repair verified closed after municipal work.",
        location: station,
        status: "verified_closed",
        rejection_reason: null,
        simulated_referral: true,
        created_at: t48,
        updated_at: t24,
      },
    ],
    notices: [
      {
        id: "NTC-0001",
        user_id: "u-supervisor",
        title: "New SOS needs attention",
        body: "SOS-0001 is waiting for acknowledgement (demo).",
        delivery: "in_app_only",
        status: "delivered",
        kind: "sos_submitted",
        event_key: "demo.sos:SOS-0001",
        related_id: "SOS-0001",
        created_at: t0,
        read: false,
        read_at: null,
      },
      {
        id: "NTC-0002",
        user_id: "u-reviewer",
        title: "Report waiting for review",
        body: "INC-0001 was submitted and needs triage (demo).",
        delivery: "in_app_only",
        status: "delivered",
        kind: "incident_submitted",
        event_key: "demo.report:INC-0001",
        related_id: "INC-0001",
        created_at: t2,
        read: false,
        read_at: null,
      },
      {
        id: "NTC-0003",
        user_id: "u-admin",
        title: "Demo seed loaded",
        body: "Operational store contains labelled demo rows for booth and QA.",
        delivery: "in_app_only",
        status: "delivered",
        kind: "general",
        event_key: "demo.seed",
        related_id: null,
        created_at: t0,
        read: false,
        read_at: null,
      },
      {
        id: "NTC-0004",
        user_id: "u-patrol",
        title: "New patrol assignment",
        body: "TSK-0001 — respond to SOS-0002 (demo, in-app only).",
        delivery: "in_app_only",
        status: "delivered",
        kind: "assignment",
        event_key: "demo.task:TSK-0001",
        related_id: "TSK-0001",
        created_at: t6,
        read: false,
        read_at: null,
      },
      {
        id: "NTC-0005",
        user_id: "u-municipal",
        title: "Streetlight ticket open",
        body: "SLT-0001 reported near Super Market Road (demo).",
        delivery: "in_app_only",
        status: "delivered",
        kind: "streetlight",
        event_key: "demo.light:SLT-0001",
        related_id: "SLT-0001",
        created_at: t6,
        read: false,
        read_at: null,
      },
    ],
    messages: [
      {
        id: "MSG-0001",
        report_id: "INC-0002",
        sender_id: "u-reviewer",
        sender_role: "reviewer",
        body: "Demo message: can you confirm the exact lane near Sedam Road?",
        created_at: t6,
        read_by: ["u-reviewer"],
      },
      {
        id: "MSG-0002",
        report_id: "INC-0002",
        sender_id: "u-citizen",
        sender_role: "public",
        body: "Demo reply: it was the lane behind the vegetable market.",
        created_at: hoursAgo(5),
        read_by: ["u-citizen"],
      },
    ],
    risk_subscriptions: [
      {
        id: "SUB-0001",
        user_id: "u-anu",
        area: "Kalaburagi",
        created_at: t48,
      },
    ],
    audit: [
      {
        id: "AUD-0010",
        at: t0,
        actor_id: "system",
        action: "demo.seed",
        target: "ops_store",
        detail: "Loaded labelled demo ops rows for authority console QA.",
      },
      {
        id: "AUD-0009",
        at: t2,
        actor_id: "u-supervisor",
        action: "sos.assign",
        target: "SOS-0002",
        detail: "Assigned unit-demo-kalaburagi (demo).",
      },
      {
        id: "AUD-0008",
        at: hoursAgo(20),
        actor_id: "u-supervisor",
        action: "report.verify",
        target: "INC-0003",
        detail: "Verified for analysis inclusion (demo).",
      },
      {
        id: "AUD-0007",
        at: t12,
        actor_id: "u-reviewer",
        action: "report.flag",
        target: "INC-0004",
        detail: "Flagged — insufficient detail (demo).",
      },
      {
        id: "AUD-0006",
        at: t6,
        actor_id: "u-municipal",
        action: "light.status",
        target: "SLT-0002",
        detail: "Marked repair_in_progress (demo).",
      },
    ],
    client_keys: [],
    seq: 20,
  };
}

function normalizeNotice(row: any): any {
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

export function normalizeDb(parsed: Partial<SurakshaDb> | null | undefined): SurakshaDb {
  const base = emptyDb();
  if (!parsed || !Array.isArray(parsed.reports)) return base;
  return {
    ...base,
    ...parsed,
    reports: parsed.reports.map((row) => ({
      ...row,
      flag_reason: row.flag_reason ?? null,
      client_id: row.client_id ?? null,
      review_history: Array.isArray(row.review_history) ? row.review_history : [],
    })),
    notices: Array.isArray(parsed.notices) ? parsed.notices.map((n) => normalizeNotice(n)) : [],
    messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    risk_subscriptions: Array.isArray(parsed.risk_subscriptions) ? parsed.risk_subscriptions : [],
    client_keys: Array.isArray(parsed.client_keys) ? parsed.client_keys : [],
    units: Array.isArray(parsed.units) && parsed.units.length ? parsed.units : base.units,
  };
}

export function loadFromFile(): SurakshaDb {
  const file = filePath();
  if (!existsSync(file)) return emptyDb();
  try {
    return normalizeDb(JSON.parse(readFileSync(file, "utf8")) as Partial<SurakshaDb>);
  } catch {
    throw new Error("Operational store could not be read. Check suraksha-store.json.");
  }
}

export function saveToFile(db: SurakshaDb) {
  const file = filePath();
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(db, null, 2));
  renameSync(tmp, file);
}

export function pgOpsEnabled(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() &&
      process.env.SURAKSHA_PG_STORE !== "0",
  );
}

function admin() {
  return createSupabaseServer(undefined, true);
}

async function loadFromTables(): Promise<SurakshaDb | null> {
  const sb = admin();
  const [
    incidents,
    sos,
    units,
    tasks,
    lights,
    notices,
    messages,
    subs,
    audit,
    keys,
    counters,
  ] = await Promise.all([
    sb.from("incidents").select("*").order("created_at", { ascending: false }),
    sb.from("sos_events").select("*").order("created_at", { ascending: false }),
    sb.from("patrol_units").select("*"),
    sb.from("patrol_tasks").select("*").order("created_at", { ascending: false }),
    sb.from("infrastructure_reports").select("*").order("created_at", { ascending: false }),
    sb.from("notices").select("*").order("created_at", { ascending: false }),
    sb.from("case_messages").select("*").order("created_at", { ascending: false }),
    sb.from("risk_subscriptions").select("*").order("created_at", { ascending: false }),
    sb.from("audit_events").select("*").order("at", { ascending: false }).limit(500),
    sb.from("client_idempotency_keys").select("key"),
    sb.from("suraksha_counters").select("value").eq("name", "seq").maybeSingle(),
  ]);

  const err =
    incidents.error ||
    sos.error ||
    units.error ||
    tasks.error ||
    lights.error ||
    notices.error ||
    messages.error ||
    subs.error ||
    audit.error ||
    keys.error;
  if (err) throw new Error(`Postgres ops load failed: ${err.message}`);

  const hasRows =
    (incidents.data?.length || 0) +
      (sos.data?.length || 0) +
      (tasks.data?.length || 0) +
      (lights.data?.length || 0) +
      (notices.data?.length || 0) >
    0;

  if (!hasRows && !(units.data?.length || 0)) return null;

  return {
    reports: (incidents.data || []).map((row) => ({
      id: row.id,
      owner_id: row.owner_id,
      category: row.category,
      when: row.when_mode,
      occurred_at: row.occurred_at,
      description: row.description || "",
      location: row.location || {},
      status: row.status,
      flag_reason: row.flag_reason ?? null,
      client_id: row.client_id ?? null,
      simulated: false as const,
      created_at: row.created_at,
      review_history: Array.isArray(row.review_history) ? row.review_history : [],
    })),
    sos: (sos.data || []).map((row) => ({
      id: row.id,
      owner_id: row.owner_id,
      status: row.status,
      location: row.location || {},
      suggested_unit_id: row.suggested_unit_id ?? null,
      assigned_unit_id: row.assigned_unit_id ?? null,
      simulated_dispatch: true as const,
      user_message: row.user_message || "",
      created_at: row.created_at,
      updated_at: row.updated_at,
    })),
    units: (units.data || []).map((row) => ({
      id: row.id,
      name: row.name,
      district: row.district || "",
      member_user_id: row.member_user_id,
      availability: row.availability,
      simulated: true as const,
      location_status: row.location_status || "depot",
      location_note: row.location_note || "",
      last_latitude: row.last_latitude ?? null,
      last_longitude: row.last_longitude ?? null,
      last_location_at: row.last_location_at ?? null,
    })),
    tasks: (tasks.data || []).map((row) => ({
      id: row.id,
      type: row.type,
      status: row.status,
      unit_id: row.unit_id ?? null,
      district: row.district ?? null,
      latitude: row.latitude ?? null,
      longitude: row.longitude ?? null,
      instruction: row.instruction || "",
      sos_id: row.sos_id ?? null,
      report_id: row.report_id ?? null,
      history: Array.isArray(row.history) ? row.history : [],
      created_at: row.created_at,
    })),
    lights: (lights.data || []).map((row) => ({
      id: row.id,
      owner_id: row.owner_id,
      fault: row.fault,
      description: row.description || "",
      location: row.location || {},
      status: row.status,
      rejection_reason: row.rejection_reason ?? null,
      simulated_referral: true as const,
      created_at: row.created_at,
      updated_at: row.updated_at,
    })),
    notices: (notices.data || []).map((row) =>
      normalizeNotice({
        id: row.id,
        user_id: row.user_id,
        title: row.title,
        body: row.body,
        status: row.status,
        kind: row.kind,
        event_key: row.event_key,
        related_id: row.related_id,
        created_at: row.created_at,
        read: row.read,
        read_at: row.read_at,
      }),
    ),
    messages: (messages.data || []).map((row) => ({
      id: row.id,
      report_id: row.report_id,
      sender_id: row.sender_id,
      sender_role: row.sender_role,
      body: row.body,
      created_at: row.created_at,
      read_by: Array.isArray(row.read_by) ? row.read_by : [],
    })),
    risk_subscriptions: (subs.data || []).map((row) => ({
      id: row.id,
      user_id: row.user_id,
      area: row.area,
      created_at: row.created_at,
    })),
    audit: (audit.data || []).map((row) => ({
      id: row.id,
      at: row.at,
      actor_id: row.actor_id,
      action: row.action,
      target: row.target,
      detail: row.detail || "",
    })),
    client_keys: (keys.data || []).map((row) => row.key as string),
    seq: Number(counters.data?.value ?? 1) || 1,
  };
}

async function loadFromWorkflowBlob(): Promise<SurakshaDb | null> {
  const sb = admin();
  const { data, error } = await sb.rpc("load_workflow_state");
  if (error) return null;
  if (!data || typeof data !== "object") return null;
  const normalized = normalizeDb(data as Partial<SurakshaDb>);
  if (!normalized.reports.length && !normalized.sos.length && !normalized.tasks.length) return null;
  return normalized;
}

/** Upsert full ops snapshot into relational tables (source of truth for Realtime). */
export async function saveToPostgres(db: SurakshaDb): Promise<void> {
  const sb = admin();

  await sb.from("suraksha_counters").upsert({ name: "seq", value: db.seq });

  if (db.units.length) {
    const { error } = await sb.from("patrol_units").upsert(
      db.units.map((u) => ({
        id: u.id,
        name: u.name,
        district: u.district,
        member_user_id: u.member_user_id,
        availability: u.availability,
        simulated: true,
        location_status: u.location_status || "depot",
        location_note: u.location_note,
        last_latitude: u.last_latitude ?? null,
        last_longitude: u.last_longitude ?? null,
        last_location_at: u.last_location_at ?? null,
      })),
    );
    if (error) throw new Error(`patrol_units upsert: ${error.message}`);
  }

  if (db.reports.length) {
    const { error } = await sb.from("incidents").upsert(
      db.reports.map((r) => ({
        id: r.id,
        owner_id: r.owner_id,
        category: r.category,
        when_mode: r.when,
        occurred_at: r.occurred_at,
        description: r.description,
        location: r.location,
        status: r.status,
        flag_reason: r.flag_reason,
        client_id: r.client_id,
        simulated: false,
        review_history: r.review_history || [],
        created_at: r.created_at,
        updated_at: new Date().toISOString(),
      })),
    );
    if (error) throw new Error(`incidents upsert: ${error.message}`);
  }

  if (db.sos.length) {
    const { error } = await sb.from("sos_events").upsert(
      db.sos.map((s) => ({
        id: s.id,
        owner_id: s.owner_id,
        status: s.status,
        location: s.location,
        suggested_unit_id: s.suggested_unit_id,
        assigned_unit_id: s.assigned_unit_id,
        simulated_dispatch: true,
        user_message: s.user_message,
        created_at: s.created_at,
        updated_at: s.updated_at,
      })),
    );
    if (error) throw new Error(`sos_events upsert: ${error.message}`);
  }

  if (db.tasks.length) {
    const { error } = await sb.from("patrol_tasks").upsert(
      db.tasks.map((t) => ({
        id: t.id,
        type: t.type,
        status: t.status,
        unit_id: t.unit_id,
        district: t.district,
        latitude: t.latitude,
        longitude: t.longitude,
        instruction: t.instruction,
        sos_id: t.sos_id,
        report_id: t.report_id,
        history: t.history || [],
        created_at: t.created_at,
        updated_at: new Date().toISOString(),
      })),
    );
    if (error) throw new Error(`patrol_tasks upsert: ${error.message}`);
  }

  if (db.lights.length) {
    const { error } = await sb.from("infrastructure_reports").upsert(
      db.lights.map((l) => ({
        id: l.id,
        owner_id: l.owner_id,
        fault: l.fault,
        description: l.description,
        location: l.location,
        status: l.status,
        rejection_reason: l.rejection_reason,
        simulated_referral: true,
        created_at: l.created_at,
        updated_at: l.updated_at,
      })),
    );
    if (error) throw new Error(`infrastructure_reports upsert: ${error.message}`);
  }

  if (db.notices.length) {
    const { error } = await sb.from("notices").upsert(
      db.notices.map((n) => ({
        id: n.id,
        user_id: n.user_id,
        title: n.title,
        body: n.body,
        delivery: "in_app_only",
        status: n.status,
        kind: n.kind,
        event_key: n.event_key,
        related_id: n.related_id,
        created_at: n.created_at,
        read: n.read,
        read_at: n.read_at,
      })),
      { onConflict: "id" },
    );
    if (error) throw new Error(`notices upsert: ${error.message}`);
  }

  if (db.messages.length) {
    const { error } = await sb.from("case_messages").upsert(
      db.messages.map((m) => ({
        id: m.id,
        report_id: m.report_id,
        sender_id: m.sender_id,
        sender_role: m.sender_role,
        body: m.body,
        created_at: m.created_at,
        read_by: m.read_by || [],
      })),
    );
    if (error) throw new Error(`case_messages upsert: ${error.message}`);
  }

  if (db.risk_subscriptions.length) {
    const { error } = await sb.from("risk_subscriptions").upsert(
      db.risk_subscriptions.map((s) => ({
        id: s.id,
        user_id: s.user_id,
        area: s.area,
        created_at: s.created_at,
      })),
    );
    if (error) throw new Error(`risk_subscriptions upsert: ${error.message}`);
  }

  if (db.audit.length) {
    const { error } = await sb.from("audit_events").upsert(
      db.audit.slice(0, 500).map((a) => ({
        id: a.id,
        at: a.at,
        actor_id: a.actor_id,
        action: a.action,
        target: a.target,
        detail: a.detail,
      })),
    );
    if (error) throw new Error(`audit_events upsert: ${error.message}`);
  }

  if (db.client_keys.length) {
    const { error } = await sb.from("client_idempotency_keys").upsert(
      db.client_keys.map((key) => ({ key })),
      { onConflict: "key", ignoreDuplicates: true },
    );
    if (error) throw new Error(`client_idempotency_keys upsert: ${error.message}`);
  }

  // Mirror blob for backup / analysis tooling that still expects one document.
  await sb.rpc("save_workflow_state", { p_state: db });
}

/** One-time: JSON file → Postgres when tables are empty. */
export async function importLegacyJsonIfNeeded(): Promise<{ imported: boolean; path: string | null }> {
  if (!pgOpsEnabled()) return { imported: false, path: null };
  const existing = await loadFromTables();
  if (existing && (existing.reports.length || existing.sos.length || existing.tasks.length || existing.lights.length)) {
    return { imported: false, path: null };
  }
  const blob = await loadFromWorkflowBlob();
  if (blob && (blob.reports.length || blob.sos.length)) {
    await saveToPostgres(blob);
    return { imported: true, path: "workflow_state" };
  }
  const file = filePath();
  if (!existsSync(file)) return { imported: false, path: null };
  const fromFile = loadFromFile();
  if (!fromFile.reports.length && !fromFile.sos.length && !fromFile.tasks.length && !fromFile.lights.length) {
    // Still seed demo unit + seq
    await saveToPostgres(fromFile);
    return { imported: true, path: file };
  }
  await saveToPostgres(fromFile);
  return { imported: true, path: file };
}

/** Process-global so Next/Turbopack duplicate module instances share one ops snapshot. */
type StoreBag = {
  mem: SurakshaDb | null;
  boot: Promise<void> | null;
  writeChain: Promise<void>;
};
const g = globalThis as typeof globalThis & { __surakshaOps?: StoreBag };
function bag(): StoreBag {
  if (!g.__surakshaOps) g.__surakshaOps = { mem: null, boot: null, writeChain: Promise.resolve() };
  return g.__surakshaOps;
}

function snapshotScore(db: SurakshaDb): number {
  return db.sos.length + db.tasks.length + db.reports.length + db.lights.length + (db.seq || 0);
}

/** True when store has no citizen/ops rows (only units or blank) — safe to load demo seed. */
function isOpsEmpty(db: SurakshaDb): boolean {
  return db.reports.length + db.sos.length + db.tasks.length + db.lights.length === 0;
}

function ensureDemoSeed(db: SurakshaDb): SurakshaDb {
  if (!isOpsEmpty(db)) return db;
  return emptyDb();
}

async function bootOnce() {
  const b = bag();
  if (!pgOpsEnabled()) {
    const fromFile = loadFromFile();
    b.mem = ensureDemoSeed(fromFile);
    if (isOpsEmpty(fromFile)) saveToFile(b.mem);
    return;
  }
  try {
    await importLegacyJsonIfNeeded();
    const fromTables = await loadFromTables();
    const fromFile = loadFromFile();
    if (!fromTables) {
      b.mem = ensureDemoSeed(fromFile);
      await saveToPostgres(b.mem);
      return;
    }
    // Seed-only PG (demo unit, no ops rows) must not wipe a richer file mirror —
    // that is what broke E2E "SOS assigned but no task" across isolates.
    if (snapshotScore(fromFile) > snapshotScore(fromTables)) {
      b.mem = ensureDemoSeed(fromFile);
      try {
        await saveToPostgres(b.mem);
      } catch (err) {
        console.error("[suraksha] postgres rehydrate from file failed; file mirror kept", err);
      }
      return;
    }
    const merged = fromTables.units.length ? fromTables : { ...fromTables, units: emptyDb().units };
    b.mem = ensureDemoSeed(merged);
    if (isOpsEmpty(merged)) {
      try {
        await saveToPostgres(b.mem);
      } catch (err) {
        console.error("[suraksha] postgres demo seed persist failed", err);
      }
    }
  } catch (err) {
    console.error("[suraksha] postgres boot failed, using file store", err);
    b.mem = ensureDemoSeed(loadFromFile());
  }
}

export async function loadDurable(): Promise<SurakshaDb> {
  const b = bag();
  if (!b.boot) b.boot = bootOnce();
  await b.boot;
  // Re-read file when it is ahead (other isolate saved) so listTasks sees new SOS tasks.
  try {
    const fromFile = loadFromFile();
    if (!b.mem || snapshotScore(fromFile) > snapshotScore(b.mem)) {
      b.mem = fromFile;
    }
  } catch {
    /* keep mem */
  }
  if (!b.mem) b.mem = emptyDb();
  return structuredClone(b.mem);
}

export async function saveDurable(db: SurakshaDb): Promise<void> {
  const b = bag();
  const run = b.writeChain.then(async () => {
    b.mem = structuredClone(db);
    saveToFile(db);
    if (!pgOpsEnabled()) return;
    try {
      await saveToPostgres(db);
    } catch (err) {
      console.error("[suraksha] postgres save failed; file mirror kept", err);
    }
  });
  b.writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  await run;
}

export async function recordAnalysisRun(input: {
  id: string;
  status: "requested" | "running" | "completed" | "failed";
  started_at?: string | null;
  finished_at?: string | null;
  input_count?: number;
  note?: string;
}) {
  if (!pgOpsEnabled()) return;
  const sb = admin();
  await sb.from("analysis_runs").upsert({
    id: input.id,
    status: input.status,
    started_at: input.started_at ?? null,
    finished_at: input.finished_at ?? null,
    input_count: input.input_count ?? 0,
    note: input.note ?? "",
  });
}

/** Admin demo reset: wipe ops snapshot to seeded emptyDb and persist. */
export async function resetDurableToSeed(actorId: string): Promise<SurakshaDb> {
  const b = bag();
  await b.writeChain;
  const fresh = emptyDb();
  fresh.audit.unshift({
    id: `AUD-${String(fresh.seq).padStart(4, "0")}`,
    at: new Date().toISOString(),
    actor_id: actorId,
    action: "admin.reset",
    target: "ops_store",
    detail: "Operational store reset to demo seed. Not a production purge tool.",
  });
  fresh.seq += 1;
  b.mem = structuredClone(fresh);
  saveToFile(fresh);
  if (pgOpsEnabled()) {
    try {
      await saveToPostgres(fresh);
    } catch (err) {
      console.error("[suraksha] postgres reset mirror failed; file seed kept", err);
    }
  }
  return structuredClone(fresh);
}
