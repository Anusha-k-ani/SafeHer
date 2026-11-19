import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { Button, Card, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { createReport, getCurrentPosition } from "@/lib/suraksha";
import { INCIDENT_CATEGORIES } from "@/lib/types";
import { colors } from "@/constants/theme";

export default function IncidentReportScreen() {
  const [category, setCategory] = useState<string>(INCIDENT_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [when, setWhen] = useState<"now" | "past">("now");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const loc = await getCurrentPosition();
      await createReport({
        category,
        when,
        description,
        lat: loc?.lat ?? null,
        lon: loc?.lon ?? null,
        client_id: `mobile-${Date.now()}`,
      });
      router.replace("/(citizen)/my-reports");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit report");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>Incident report</Title>
          <Muted>Choose what happened. Location is attached from GPS when available.</Muted>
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
            label="Description"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            style={{ minHeight: 96, textAlignVertical: "top" }}
          />
          <Pressable onPress={() => setWhen(when === "now" ? "past" : "now")} style={styles.chip}>
            <Text style={styles.chipText}>When: {when === "now" ? "Happening now" : "Past incident"}</Text>
          </Pressable>
          <ErrorText>{error}</ErrorText>
          <Button label="Submit report" onPress={submit} loading={loading} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
