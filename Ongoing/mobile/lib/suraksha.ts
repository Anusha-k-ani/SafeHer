import { api } from "./api";
import type {
  Audit,
  IncidentReport,
  Notice,
  Overview,
  PatrolTask,
  PatrolUnit,
  ReportMessage,
  RiskSubscription,
  SosAlert,
  StreetlightReport,
} from "./types";

export async function fetchReports() {
  return api<{ ok: true; reports: IncidentReport[] }>("/api/suraksha/reports");
}

export async function createReport(body: {
  category: string;
  when?: "now" | "past";
  occurred_at?: string;
  description?: string;
  lat?: number | null;
  lon?: number | null;
  client_id?: string;
}) {
  return api<{ ok: true; report: IncidentReport }>("/api/suraksha/reports", { method: "POST", body });
}

export async function reviewReport(id: string, status: IncidentReport["status"], reason?: string) {
  return api<{ ok: true; report: IncidentReport }>("/api/suraksha/reports", {
    method: "PATCH",
    body: { id, status, reason },
  });
}

export async function fetchSos() {
  return api<{ ok: true; alerts: SosAlert[] }>("/api/suraksha/sos");
}

export async function createSos(lat?: number | null, lon?: number | null) {
  return api<{ ok: true; alert: SosAlert }>("/api/suraksha/sos", { method: "POST", body: { lat, lon } });
}

export async function patchSos(body: { id: string; action?: string; unit_id?: string; status?: SosAlert["status"] }) {
  return api<{ ok: true; alert?: SosAlert }>("/api/suraksha/sos", { method: "PATCH", body });
}

export async function fetchLights() {
  return api<{ ok: true; lights: StreetlightReport[] }>("/api/suraksha/lights");
}

export async function createLight(body: {
  fault: string;
  description?: string;
  lat?: number | null;
  lon?: number | null;
}) {
  return api<{ ok: true; light: StreetlightReport }>("/api/suraksha/lights", { method: "POST", body });
}

export async function patchLight(body: {
  id: string;
  status?: StreetlightReport["status"];
  reason?: string;
  action?: string;
}) {
  return api<{ ok: true; light: StreetlightReport }>("/api/suraksha/lights", { method: "PATCH", body });
}

export async function fetchTasks() {
  return api<{ ok: true; tasks: PatrolTask[]; units: PatrolUnit[] }>("/api/suraksha/tasks");
}

export async function createTask(body: {
  type: string;
  unit_id: string;
  instruction?: string;
  district?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  report_id?: string | null;
}) {
  return api<{ ok: true; task: PatrolTask }>("/api/suraksha/tasks", { method: "POST", body });
}

export async function patchTask(body: {
  id?: string;
  action?: string;
  status?: PatrolTask["status"];
  unit_id?: string;
  note?: string;
  availability?: PatrolUnit["availability"];
  lat?: number | null;
  lon?: number | null;
}) {
  return api<{ ok: true; task?: PatrolTask; unit?: PatrolUnit }>("/api/suraksha/tasks", {
    method: "PATCH",
    body,
  });
}

export async function fetchInbox() {
  return api<{
    ok: true;
    notices: Notice[];
    unread_count: number;
    audit: Audit[];
    overview: Overview | null;
  }>("/api/suraksha/inbox");
}

export async function markNoticeRead(id: string) {
  return api<{ ok: true; notice: Notice; unread_count: number }>("/api/suraksha/inbox", {
    method: "PATCH",
    body: { action: "mark_read", id },
  });
}

export async function markAllNoticesRead() {
  return api<{ ok: true; updated: number; unread_count: number }>("/api/suraksha/inbox", {
    method: "PATCH",
    body: { action: "mark_all_read" },
  });
}

export async function fetchMessages(reportId: string) {
  return api<{ ok: true; messages: ReportMessage[] }>(
    `/api/suraksha/messages?report_id=${encodeURIComponent(reportId)}`,
  );
}

export async function sendMessage(reportId: string, body: string) {
  return api<{ ok: true; message: ReportMessage }>("/api/suraksha/messages", {
    method: "POST",
    body: { report_id: reportId, body },
  });
}

export async function fetchSubscriptions() {
  return api<{ ok: true; subscriptions: RiskSubscription[] }>("/api/suraksha/subscriptions");
}

export async function subscribeRiskArea(area: string) {
  return api<{ ok: true; subscription: RiskSubscription }>("/api/suraksha/subscriptions", {
    method: "POST",
    body: { area },
  });
}

export async function unsubscribeRiskArea(id: string) {
  return api<{ ok: true }>(`/api/suraksha/subscriptions?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function fetchAnalysis(name: string) {
  return api<unknown>(`/api/suraksha/analysis/${name}`, { auth: false });
}

export async function getCurrentPosition(): Promise<{ lat: number; lon: number } | null> {
  try {
    const Location = await import("expo-location");
    const permission = await Promise.race([
      Location.requestForegroundPermissionsAsync(),
      new Promise<{ status: "denied" }>((resolve) => setTimeout(() => resolve({ status: "denied" }), 2500)),
    ]);
    if (permission.status !== "granted") return null;
    const pos = (await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
    ])) as { coords: { latitude: number; longitude: number } } | null;
    if (!pos) return null;
    return { lat: pos.coords.latitude, lon: pos.coords.longitude };
  } catch {
    return null;
  }
}

/** Aliases used by older screen drafts. */
export const listReports = fetchReports;
export const listSos = fetchSos;
export const listLights = fetchLights;
export const listTasks = fetchTasks;
export const getInbox = fetchInbox;
export const getAnalysis = fetchAnalysis;
export const getExports = async () => api<{ ok: boolean; [key: string]: unknown }>("/api/suraksha/exports");
