import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Button, Card, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { RISK_DOCK_CLEARANCE_FLOATING } from "@/components/RiskAlertDock";
import { ApiError } from "@/lib/api";
import { createReport, getCurrentPosition } from "@/lib/suraksha";
import { INCIDENT_CATEGORIES } from "@/lib/types";
import { colors } from "@/constants/theme";

export default function IncidentReportScreen() {
  const [category, setCategory] = useState<string>(INCIDENT_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [when, setWhen] = useState<"now" | "past">("now");
  const [pastTime, setPastTime] = useState("");
  const [locationNote, setLocationNote] = useState("Location will be added if you allow it.");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const clientIdRef = useRef(`mobile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  async function captureLocation() {
    setError("");
    try {
      const loc = await getCurrentPosition();
      if (loc?.lat != null && loc?.lon != null) {
        setLocationNote(`Location ready (${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}).`);
        return loc;
      }
      setLocationNote("Location unavailable. You can still submit without coordinates.");
      return null;
    } catch {
      setLocationNote("Location unavailable. You can still submit without coordinates.");
      return null;
    }
  }

  async function submit() {
    if (loading || submittedId) return;
    const text = description.trim();
    if (text.length < 8) {
      setError("Please describe what happened in at least a short sentence.");
      return;
    }
    if (when === "past" && !pastTime.trim()) {
      setError("For a past incident, enter the approximate date and time (for example 2026-11-20 18:30).");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const loc = await getCurrentPosition();
      if (loc?.lat != null && loc?.lon != null) {
        setLocationNote(`Location included (${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}).`);
      } else {
        setLocationNote("Submitted without precise coordinates.");
      }
      const occurred =
        when === "past" && pastTime.trim()
          ? new Date(pastTime.trim()).toISOString()
          : new Date().toISOString();
      if (Number.isNaN(Date.parse(occurred))) {
        throw new Error("The date and time you entered could not be understood. Use a format like 2026-11-20 18:30.");
      }
      const result = await createReport({
        category,
        when,
        occurred_at: occurred,
        description: text,
        lat: loc?.lat ?? null,
        lon: loc?.lon ?? null,
        client_id: clientIdRef.current,
      });
      setSubmittedId(result.report.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : "Could not submit report");
    } finally {
      setLoading(false);
    }
  }

  if (submittedId) {
    return (
      <Screen>
        <Card>
          <Title>Report submitted</Title>
          <Muted>
            Your report was saved. Share this ID if an officer asks for it: {submittedId}. This is not a police FIR and does not call 112.
          </Muted>
          <View style={{ height: 12 }} />
          <Button label="View my reports" onPress={() => router.replace("/(citizen)/my-reports")} />
          <View style={{ height: 8 }} />
          <Button
            label="File another report"
            onPress={() => {
              clientIdRef.current = `mobile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
              setSubmittedId(null);
              setDescription("");
              setWhen("now");
              setPastTime("");
              setError("");
            }}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE_FLOATING }} keyboardShouldPersistTaps="handled">
        <Card>
          <Title>Report an incident</Title>
          <Muted>
            Choose what happened, describe it in your own words, and add location when possible. Required: category and description.
          </Muted>

          <Text style={styles.section}>What happened?</Text>
          {INCIDENT_CATEGORIES.map((item) => (
            <Pressable
              key={item}
              onPress={() => setCategory(item)}
              style={[styles.chip, category === item && styles.chipActive]}
            >
              <Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text>
            </Pressable>
          ))}

          <Field
            label="Description (required)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            style={{ minHeight: 96, textAlignVertical: "top" }}
          />

          <Text style={styles.section}>When did it happen?</Text>
          <Pressable onPress={() => setWhen("now")} style={[styles.chip, when === "now" && styles.chipActive]}>
            <Text style={[styles.chipText, when === "now" && styles.chipTextActive]}>Happening now</Text>
          </Pressable>
          <Pressable onPress={() => setWhen("past")} style={[styles.chip, when === "past" && styles.chipActive]}>
            <Text style={[styles.chipText, when === "past" && styles.chipTextActive]}>Past incident</Text>
          </Pressable>
          {when === "past" ? (
            <Field
              label="Approximate date and time"
              value={pastTime}
              onChangeText={setPastTime}
              placeholder="2026-11-20 18:30"
            />
          ) : null}

          <Text style={styles.section}>Where did it happen?</Text>
          <Muted>{locationNote}</Muted>
          <Muted>Photographs are not required and are not supported in this version.</Muted>
          <Pressable onPress={() => void captureLocation()} style={styles.chip}>
            <Text style={styles.chipText}>Refresh location</Text>
          </Pressable>

          <ErrorText>{error}</ErrorText>
          <Button label={loading ? "Submitting…" : "Submit report"} onPress={submit} loading={loading} disabled={loading} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 12,
    marginBottom: 8,
    color: colors.text,
    fontWeight: "800",
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    backgroundColor: "#fff",
  },
  chipActive: {
    borderColor: colors.brand,
    backgroundColor: "#ECFDF5",
  },
  chipText: {
    color: colors.text,
    fontWeight: "600",
  },
  chipTextActive: {
    color: colors.brand,
  },
});
