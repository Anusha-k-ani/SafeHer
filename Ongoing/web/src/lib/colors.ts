import type { SafetyLevel } from "./types";

/** SurakshaSetu product palette — authority dashboard + shared UI. */
export const BRAND = {
  navy: "#17243A",
  primary: "#4F46E5",
  primaryLight: "#EEF2FF",
  teal: "#0D9488",
  tealLight: "#F0FDFA",
  background: "#F5F7FB",
  surface: "#FFFFFF",
  safe: "#16A34A",
  safeLight: "#F0FDF4",
  moderate: "#D97706",
  moderateLight: "#FFFBEB",
  unsafe: "#DC2626",
  unsafeLight: "#FEF2F2",
  critical: "#DC2626",
  dark: "#17243A",
  mid: "#334155",
  muted: "#64748B",
  rule: "#E2E8F0",
} as const;

export function safetyLevelColor(level: SafetyLevel): string {
  switch (level) {
    case "Safe":
      return BRAND.safe;
    case "Moderate":
      return BRAND.moderate;
    case "Unsafe":
      return BRAND.unsafe;
  }
}

export function safetyLevelBg(level: SafetyLevel): string {
  switch (level) {
    case "Safe":
      return BRAND.safeLight;
    case "Moderate":
      return BRAND.moderateLight;
    case "Unsafe":
      return BRAND.unsafeLight;
  }
}

export function riskLevelColor(level: string | null | undefined): string {
  const v = (level || "").toLowerCase();
  if (v === "high" || v === "critical") return BRAND.critical;
  if (v === "medium" || v === "moderate") return BRAND.moderate;
  if (v === "low") return BRAND.safe;
  return BRAND.muted;
}
