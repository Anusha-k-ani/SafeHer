import { ScrollView } from "react-native";
import { router } from "expo-router";
import { Button, Card, Muted, Screen, Title } from "@/components/ui";

export default function ReportHub() {
  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>Choose report type</Title>
          <Muted>Incidents go to police review. Streetlight faults go to municipal workflow.</Muted>
          <Button label="Incident / safety concern" onPress={() => router.push("/(citizen)/incident")} />
          <Button label="Streetlight / infrastructure" variant="secondary" onPress={() => router.push("/(citizen)/streetlight")} />
          <Button label="View my reports" variant="ghost" onPress={() => router.push("/(citizen)/my-reports")} />
        </Card>
      </ScrollView>
    </Screen>
  );
}
