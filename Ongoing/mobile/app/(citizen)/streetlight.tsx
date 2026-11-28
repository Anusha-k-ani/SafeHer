import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { router } from "expo-router";
import { Button, Card, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { RISK_DOCK_CLEARANCE_FLOATING } from "@/components/RiskAlertDock";
import { ApiError } from "@/lib/api";
import { createLight, getCurrentPosition } from "@/lib/suraksha";
import { LIGHT_FAULTS } from "@/lib/types";
import { colors } from "@/constants/theme";

export default function StreetlightScreen() {
  const [fault, setFault] = useState<string>(LIGHT_FAULTS[0]);
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const loc = await getCurrentPosition();
      await createLight({
        fault,
        description,
        lat: loc?.lat ?? null,
        lon: loc?.lon ?? null,
      });
      router.replace("/(citizen)/my-reports");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit streetlight report");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE_FLOATING }} keyboardShouldPersistTaps="handled">
        <Card>
          <Title>Streetlight report</Title>
          <Muted>Municipal teams review these through the Suraksha lights workflow.</Muted>
          {LIGHT_FAULTS.map((item) => (
            <Pressable
              key={item}
              onPress={() => setFault(item)}
              style={[styles.chip, fault === item && styles.chipActive]}
            >
              <Text style={[styles.chipText, fault === item && styles.chipTextActive]}>{item}</Text>
            </Pressable>
          ))}
          <Field
            label="Details"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            style={{ minHeight: 96, textAlignVertical: "top" }}
          />
          <ErrorText>{error}</ErrorText>
          <Button label="Submit" onPress={submit} loading={loading} />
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
