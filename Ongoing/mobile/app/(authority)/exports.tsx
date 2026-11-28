import { useState } from "react";
import { Alert, ScrollView } from "react-native";
import { Button, Card, Muted, Screen, Title } from "@/components/ui";
import { apiBaseUrl, getAccessToken } from "@/lib/api";

export default function ExportsScreen() {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");

  async function download(kind: string) {
    setBusy(true);
    try {
      const token = await getAccessToken();
      const res = await fetch(`${apiBaseUrl()}/api/suraksha/exports?kind=${kind}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text || "Export failed");
      setPreview(text.slice(0, 800));
      Alert.alert("Export ready", `${kind} CSV loaded (${text.length} chars). Preview shown below.`);
    } catch (err) {
      Alert.alert("Export failed", err instanceof Error ? err.message : "Could not export");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>Exports</Title>
          <Muted>Download report and hotspot lists as spreadsheet files.</Muted>
          <Button label="Export incidents" loading={busy} onPress={() => download("incidents")} />
          <Button label="Export safety hotspots" variant="secondary" loading={busy} onPress={() => download("hotspots")} />
          {preview ? <Muted>{preview}</Muted> : null}
        </Card>
      </ScrollView>
    </Screen>
  );
}
