/** Mirrored Suraksha domain types used by the mobile API client. */

export type Role = "public" | "supervisor" | "reviewer" | "patrol" | "municipal" | "admin";

export const INCIDENT_CATEGORIES = [
  "Verbal harassment / eve-teasing",
  "Stalking or being followed",
  "Unwanted touching / sexual harassment",
  "Threats or intimidation",
  "Physical assault",
  "Inappropriate gestures or behaviour",
  "Attempted abduction",
  "Other incident",
  "Not sure",
] as const;

export const LIGHT_FAULTS = [
  "Streetlight not working",
  "Streetlight flickering",
  "Multiple lights not functioning",
  "Poor illumination on a road segment",
  "Other infrastructure problem",
] as const;

export type SosStatus =
  | "created"
  | "location_unavailable"
  | "notification_attempted"
  | "notification_failed"
  | "acknowledged"
  | "unit_assigned"
  | "responding"
  | "resolved"
  | "escalated"
  | "cancelled";

export type TaskStatus =
  | "created"
  | "unit_selected"
  | "notified"
  | "acknowledged"
  | "responding"
  | "arrived"
  | "completed"
  | "declined"
  | "unavailable"
  | "reassigned"
  | "cancelled"
  | "escalated";

export type LightStatus =
  | "reported"
  | "under_review"
  | "forwarded"
  | "accepted"
  | "rejected"
  | "work_assigned"
  | "repair_in_progress"
  | "repair_completed"
  | "awaiting_verification"
  | "verified_closed";

export type LocationFix = {
  latitude: number | null;
  longitude: number | null;
  district: string | null;
  street_id: string | null;
  street_name: string | null;
  locality?: string | null;
  area?: string | null;
  state?: string | null;
  display_name?: string | null;
  geocode_status?: "resolved" | "partial" | "unavailable" | "skipped";
  match_status: "district_only" | "outside_karnataka" | "missing" | "not_verified";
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
  status: "submitted" | "under_review" | "verified" | "flagged";
  flag_reason: string | null;
  client_id: string | null;
  simulated: false;
  created_at: string;
  review_history?: { at: string; by: string; status: string; note: string }[];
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
  last_latitude?: number | null;
  last_longitude?: number | null;
  last_location_at?: string | null;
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
  delivery: "in_app_only" | "simulated_not_sent_to_a_phone";
  status?: "created" | "pending" | "delivered" | "read" | "failed";
  kind?: string;
  event_key?: string;
  related_id?: string | null;
  created_at: string;
  read: boolean;
  read_at?: string | null;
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
  area: string;
  created_at: string;
};

export type Audit = {
  id: string;
  at: string;
  actor_id: string;
  action: string;
  target: string;
  detail: string;
};

export type Overview = {
  active_sos: number;
  unacknowledged_sos: number;
  reports_waiting: number;
  units_available: number;
  units_assigned: number;
  open_lights: number;
  lights_waiting_civic: number;
  simulated: true;
};

export type AuthUser = {
  id: string;
  name: string;
  role: Role;
  username: string;
  /** True when using an anonymous citizen session (no account). */
  guest?: boolean;
};

export type LoginKind = "user" | "authority";

export type AuditEntry = Audit;

export function isMobileRole(role: Role): boolean {
  return role === "public" || role === "patrol";
}

export function homeFor(role: Role): string {
  if (role === "public") return "/(citizen)/(tabs)";
  if (role === "patrol") return "/(patrol)";
  return "/web-admin";
}

export function isAuthorityRole(role: Role): boolean {
  return role === "supervisor" || role === "reviewer" || role === "admin";
}

export function formatLocation(fix: Partial<LocationFix> | null | undefined): string {
  if (!fix) return "Location unavailable";
  if (fix.display_name) return fix.display_name;
  const parts = [fix.street_name, fix.locality, fix.area, fix.district, fix.state].filter(
    (part): part is string => Boolean(part && String(part).trim()),
  );
  if (parts.length) return parts.join(", ");
  if (fix.latitude != null && fix.longitude != null) {
    return `${fix.latitude.toFixed(5)}, ${fix.longitude.toFixed(5)}`;
  }
  return "Location unavailable";
}

export function nextLightStatuses(from: LightStatus): LightStatus[] {
  const table: Record<LightStatus, LightStatus[]> = {
    reported: ["under_review"],
    under_review: ["forwarded", "rejected"],
    forwarded: ["accepted", "rejected"],
    accepted: ["work_assigned"],
    rejected: [],
    work_assigned: ["repair_in_progress"],
    repair_in_progress: ["repair_completed"],
    repair_completed: ["awaiting_verification"],
    awaiting_verification: ["verified_closed", "repair_in_progress"],
    verified_closed: [],
  };
  return table[from];
}

export function nextTaskStatuses(from: TaskStatus): TaskStatus[] {
  const table: Record<TaskStatus, TaskStatus[]> = {
    created: ["unit_selected", "cancelled"],
    unit_selected: ["notified", "reassigned", "cancelled"],
    notified: ["acknowledged", "declined", "unavailable", "escalated", "reassigned", "cancelled"],
    acknowledged: ["responding", "unavailable", "reassigned", "cancelled"],
    responding: ["arrived", "unavailable", "escalated"],
    arrived: ["completed"],
    completed: [],
    declined: ["reassigned", "cancelled"],
    unavailable: ["reassigned", "cancelled"],
    reassigned: ["unit_selected"],
    cancelled: [],
    escalated: ["unit_selected", "cancelled"],
  };
  return table[from];
}

export function nextSosStatuses(from: SosStatus): SosStatus[] {
  const table: Record<SosStatus, SosStatus[]> = {
    created: ["location_unavailable", "notification_attempted", "notification_failed", "cancelled"],
    location_unavailable: ["notification_attempted", "cancelled"],
    notification_attempted: ["acknowledged", "notification_failed", "escalated", "cancelled"],
    notification_failed: ["notification_attempted", "escalated", "cancelled"],
    acknowledged: ["unit_assigned", "resolved", "escalated", "cancelled"],
    unit_assigned: ["responding", "escalated", "cancelled"],
    responding: ["resolved", "escalated"],
    resolved: [],
    escalated: ["acknowledged", "unit_assigned", "cancelled"],
    cancelled: [],
  };
  return table[from];
}
