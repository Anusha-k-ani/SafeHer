import { useState } from "react";
import { ScrollView } from "react-native";
import { Button, Card, ErrorText, Muted, Pill, Screen, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { callNumber, shareLocationToPoliceAndTrusted } from "@/lib/emergency";
import { HELPLINES } from "@/lib/helplines";
import { createSos, getCurrentPosition } from "@/lib/suraksha";
import type { SosAlert } from "@/lib/types";

export default function SosScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [alert, setAlert] = useState<SosAlert | null>(null);

  async function sendRiskAlert() {
    setLoading(true);
    setError("");
    try {
      const loc = await getCurrentPosition();
      const res = await createSos(loc?.lat ?? null, loc?.lon ?? null);
      setAlert(res.alert);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send risk alert");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>Risk alert</Title>
          <Muted>
            Sends an in-app alert to the Suraksha authority board. This does not call a live control room by itself.
            Use phone helplines below for immediate help.
          </Muted>
          <Button label="Send in-app risk alert" variant="danger" loading={loading} onPress={sendRiskAlert} />
          <ErrorText>{error}</ErrorText>
          {alert ? (
            <>
              <Pill label={alert.status} tone="warn" />
              <Muted>{alert.user_message}</Muted>
            </>
          ) : null}
        </Card>
        <Card>
          <Title>Device emergency actions</Title>
          <Button label="Share live location" onPress={() => void shareLocationToPoliceAndTrusted()} />
          {HELPLINES.map((line) => (
            <Button
              key={line.number}
              label={`${line.name}: ${line.number}`}
              variant="ghost"
              onPress={() => callNumber(line.number)}
            />
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}
