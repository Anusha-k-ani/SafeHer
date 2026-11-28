import { ScrollView } from "react-native";
import { Card, Muted, Screen, Title } from "@/components/ui";
import { RISK_DOCK_CLEARANCE_FLOATING } from "@/components/RiskAlertDock";

export default function AboutScreen() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE_FLOATING }}>
        <Card>
          <Title>SurakshaSetu</Title>
          <Muted>Safe Spaces. Stronger Communities.</Muted>
          <Muted>
            SurakshaSetu helps citizens report safety concerns and helps authorities review them. Use the same account
            on phone and web.
          </Muted>
        </Card>
      </ScrollView>
    </Screen>
  );
}
