import { api } from "./api";
import type {
  Audit,
  IncidentReport,
  Notice,
  Overview,
  PatrolTask,
  PatrolUnit,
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
    audit: Audit[];
    overview: Overview | null;
  }>("/api/suraksha/inbox");
}

export async function fetchAnalysis(name: string) {
  return api<unknown>(`/api/suraksha/analysis/${name}`, { auth: false });
}

export async function getCurrentPosition(): Promise<{ lat: number; lon: number } | null> {
  const Location = await import("expo-location");
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") return null;
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { lat: pos.coords.latitude, lon: pos.coords.longitude };
}

/** Aliases used by older screen drafts. */
export const listReports = fetchReports;
export const listSos = fetchSos;
export const listLights = fetchLights;
export const listTasks = fetchTasks;
export const getInbox = fetchInbox;
export const getAnalysis = fetchAnalysis;
export const getExports = async () => api<{ ok: boolean; [key: string]: unknown }>("/api/suraksha/exports");
