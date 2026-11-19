import { ScrollView } from "react-native";
import { Card, Muted, Screen, Title } from "@/components/ui";

export default function CommunityScreen() {
  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>Community</Title>
          <Muted>
            Community reports help highlight streets and areas that need attention. Verified reports inform the
            authority map and analysis products — they are not a crime prediction.
          </Muted>
        </Card>
        <Card>
          <Title>How to help</Title>
          <Muted>1. File accurate incident or streetlight reports with GPS.</Muted>
          <Muted>2. Check the safety map for nearby community signals.</Muted>
          <Muted>3. Use SOS only when you need in-app escalation plus phone helplines.</Muted>
        </Card>
      </ScrollView>
    </Screen>
  );
}
