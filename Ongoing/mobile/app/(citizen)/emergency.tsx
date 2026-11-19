import { ScrollView } from "react-native";
import { Button, Card, Muted, Screen, Title } from "@/components/ui";
import { callNumber, shareLocationToPoliceAndTrusted, triggerFullSos } from "@/lib/emergency";
import { HELPLINES } from "@/lib/helplines";

export default function EmergencyScreen() {
  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>Emergency</Title>
          <Muted>Use phone dialing and location share for immediate help. In-app SOS is available on the SOS tab.</Muted>
          <Button label="Call 112 & share location" variant="danger" onPress={() => void triggerFullSos()} />
          <Button label="Share location to police" variant="secondary" onPress={() => void shareLocationToPoliceAndTrusted()} />
        </Card>
        {HELPLINES.map((line) => (
          <Card key={line.id}>
            <Title>{line.name}</Title>
            <Muted>{line.description}</Muted>
            <Button label={`Call ${line.number}`} onPress={() => callNumber(line.number)} />
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
