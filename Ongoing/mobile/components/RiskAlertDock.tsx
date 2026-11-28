import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { usePathname } from "expo-router";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { createSos, getCurrentPosition } from "@/lib/suraksha";
import { colors } from "@/constants/theme";

type Phase = "idle" | "armed" | "sending";
type SosResult = { ok: true; text: string } | { ok: false; text: string };

/**
 * Extra scroll padding for stack screens that still use the floating dock.
 * Tab screens mount the dock inside the tab bar, so they only need a small buffer.
 */
export const RISK_DOCK_CLEARANCE = 24;
export const RISK_DOCK_CLEARANCE_FLOATING = 120;

async function sendAlert(): Promise<SosResult> {
  try {
    const loc = await getCurrentPosition();
    const res = await createSos(loc?.lat ?? null, loc?.lon ?? null);
    const place =
      loc == null
        ? "Location was not shared."
        : "Device coordinates were attached when available.";
    const assigned = res.alert.assigned_unit_id
      ? "Nearest on-duty unit was assigned in-app (not live CAD)."
      : "Waiting for an on-duty unit — open Notifications for updates.";
    return {
      ok: true,
      text: `${res.alert.id} · ${res.alert.status.replaceAll("_", " ")}. ${place} ${assigned} ${res.alert.user_message}`,
    };
  } catch (err) {
    return {
      ok: false,
      text:
        err instanceof ApiError
          ? err.message
          : "The emergency report could not be saved. If you are in danger, call 112.",
    };
  }
}

function usePulse(active: boolean, armed: boolean) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!active) {
      t.value = withTiming(0, { duration: 200 });
      return;
    }
    t.value = withRepeat(
      withSequence(
        withTiming(1, { duration: armed ? 420 : 900, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: armed ? 420 : 900, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [active, armed, t]);
  return useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(t.value, [0, 1], [1, armed ? 1.06 : 1.03]) }],
    shadowOpacity: interpolate(t.value, [0, 1], [0.25, armed ? 0.55 : 0.35]),
  }));
}

export function RiskAlertButton({
  dock = false,
  onResult,
}: {
  dock?: boolean;
  onResult?: (result: SosResult) => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [left, setLeft] = useState(3);
  const [result, setResult] = useState<SosResult | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulse = usePulse(true, phase === "armed");
  const pressY = useSharedValue(0);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressY.value }],
  }));

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  function disarm() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setPhase("idle");
    setLeft(3);
    pressY.value = withTiming(0, { duration: 160 });
  }

  async function press() {
    if (phase === "sending") return;
    if (phase === "idle") {
      setResult(null);
      setPhase("armed");
      setLeft(3);
      pressY.value = withTiming(dock ? 4 : 8, { duration: 120 });
      timer.current = setInterval(() => {
        setLeft((n) => {
          if (n <= 1) {
            disarm();
            return 3;
          }
          return n - 1;
        });
      }, 1000);
      return;
    }
    if (timer.current) clearInterval(timer.current);
    setPhase("sending");
    pressY.value = withTiming(dock ? 4 : 8, { duration: 80 });
    try {
      const next = await sendAlert();
      setResult(next);
      onResult?.(next);
    } finally {
      setPhase("idle");
      setLeft(3);
      pressY.value = withTiming(0, { duration: 160 });
    }
  }

  const label =
    phase === "sending"
      ? "Saving report…"
      : phase === "armed"
        ? `Press again to confirm (${left}s)`
        : "Create emergency report";

  return (
    <View style={dock ? undefined : styles.block}>
      <Animated.View style={[pulse, pressStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          disabled={phase === "sending"}
          onPress={() => void press()}
          style={[
            styles.button,
            dock ? styles.buttonDock : styles.buttonLarge,
            phase === "armed" && styles.buttonArmed,
            phase === "sending" && styles.buttonDisabled,
          ]}
        >
          {phase === "sending" ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <FontAwesome name="bell" size={dock ? 18 : 28} color="#fff" />
          )}
          <Text style={[styles.label, !dock && styles.labelLarge]}>{label}</Text>
        </Pressable>
      </Animated.View>
      <Text style={dock ? styles.noteDock : styles.note}>
        {dock
          ? "Press twice to confirm. Does not call 112."
          : "Press once to prepare, then again within 3 seconds to save an emergency report. This does not call 112."}
      </Text>
      {result ? (
        <Text style={[styles.result, result.ok ? styles.resultOk : styles.resultBad]}>{result.text}</Text>
      ) : null}
    </View>
  );
}

type DockProps = {
  /** When true, sits in normal flow (e.g. above the tab bar). */
  embedded?: boolean;
};

/** Bottom In-app SOS bar for logged-in citizens (separate from Risk Alerts). */
export function RiskAlertDock({ embedded = false }: DockProps) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  if (loading || !user || user.role !== "public") return null;
  // Hide on map / emergency / demo — emergency screen hosts its own SOS control.
  if (
    pathname.includes("/sos") ||
    pathname.includes("/emergency") ||
    pathname.includes("/map") ||
    pathname.includes("/demo/") ||
    pathname.includes("/login") ||
    pathname.includes("/signup")
  ) {
    return null;
  }

  const body = (
    <View style={styles.dock} accessibilityLabel="Emergency report">
      <RiskAlertButton dock />
    </View>
  );

  if (embedded) return body;

  // Floating variant for stack screens (no tab bar).
  const bottomPad = Math.max(insets.bottom, 12) + (Platform.OS === "web" ? 8 : 0);
  return (
    <View pointerEvents="box-none" style={[styles.dockWrap, { bottom: bottomPad }]}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  dockWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
  },
  dock: {
    backgroundColor: "#fff",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  block: {
    gap: 10,
  },
  button: {
    backgroundColor: "#B42318",
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    shadowColor: "#7F1D1D",
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 12,
    elevation: 8,
  },
  buttonDock: {
    height: 52,
    paddingHorizontal: 18,
  },
  buttonLarge: {
    minHeight: 112,
    flexDirection: "column",
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  buttonArmed: {
    backgroundColor: "#E02424",
  },
  buttonDisabled: {
    opacity: 0.75,
  },
  label: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: 0.3,
  },
  labelLarge: {
    fontSize: 16,
    marginTop: 4,
  },
  note: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    lineHeight: 18,
  },
  noteDock: {
    marginTop: 4,
    textAlign: "center",
    color: colors.muted,
    fontSize: 11,
    lineHeight: 14,
  },
  result: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
  },
  resultOk: {
    color: colors.brand,
  },
  resultBad: {
    color: colors.danger,
  },
});
