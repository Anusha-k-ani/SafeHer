import { ScrollView } from "react-native";
import { Card, Muted, Screen, Title } from "@/components/ui";

export default function AboutScreen() {
  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>SurakshaSetu</Title>
          <Muted>Safe Spaces. Stronger Communities.</Muted>
          <Muted>
            Mobile companion for the Suraksha web platform. Citizen reports, risk alerts, and authority workflows
            share the same Suraksha APIs.
          </Muted>
        </Card>
      </ScrollView>
    </Screen>
  );
}
