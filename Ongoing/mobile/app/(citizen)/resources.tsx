import { ScrollView } from "react-native";
import { Card, Muted, Screen, Title } from "@/components/ui";
import { HELPLINES } from "@/lib/helplines";

export default function ResourcesScreen() {
  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>Safety resources</Title>
          <Muted>Helplines and guidance for women&apos;s safety in Karnataka. Prefer 112 for immediate danger.</Muted>
        </Card>
        {HELPLINES.map((line) => (
          <Card key={line.id}>
            <Title>{line.name}</Title>
            <Muted>{line.number}</Muted>
            <Muted>{line.description}</Muted>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
