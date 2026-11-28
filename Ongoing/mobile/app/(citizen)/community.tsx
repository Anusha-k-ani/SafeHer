import { ScrollView } from "react-native";
import { Card, Muted, Screen, Title } from "@/components/ui";
import { RISK_DOCK_CLEARANCE_FLOATING } from "@/components/RiskAlertDock";

export default function CommunityScreen() {
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE_FLOATING }}>
        <Card>
          <Title>Community</Title>
          <Muted>
            Shared reports help show streets and areas that need attention. Verified reports support the safety map.
            They are not a crime prediction.
          </Muted>
        </Card>
        <Card>
          <Title>How to help</Title>
          <Muted>1. File accurate incident or streetlight reports with location when possible.</Muted>
          <Muted>2. Check the safety map for nearby reports and alerts.</Muted>
          <Muted>3. For danger, call 112. You can also create an in-app emergency report.</Muted>
        </Card>
      </ScrollView>
    </Screen>
  );
}
