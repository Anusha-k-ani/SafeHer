import { useState } from "react";
import { ScrollView } from "react-native";
import { Button, Card, Muted, Pill, Screen, Title } from "@/components/ui";

type DemoReport = { id: string; category: string; area: string; status: string; summary: string };

const INITIAL: DemoReport[] = [
  { id: "DEMO-217", category: "Harassment", area: "Central Bengaluru", status: "submitted", summary: "Sample incident for reviewing the authority workflow." },
  { id: "DEMO-214", category: "Streetlight concern", area: "South Bengaluru", status: "under_review", summary: "Sample infrastructure report awaiting a review." },
  { id: "DEMO-208", category: "Unsafe feeling", area: "East Bengaluru", status: "verified", summary: "Sample report with a completed review." },
];

export default function AuthorityDemoScreen() {
  const [reports, setReports] = useState(INITIAL);

  function markReviewed(id: string) {
    setReports((current) => current.map((report) => (report.id === id ? { ...report, status: "under_review" } : report)));
  }

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card>
          <Title>Authority demo</Title>
          <Muted>Review fictional incidents. Nothing is written to the Suraksha store.</Muted>
        </Card>
        {reports.map((report) => (
          <Card key={report.id}>
            <Pill label={report.status} tone={report.status === "verified" ? "ok" : "warn"} />
            <Title>{report.category}</Title>
            <Muted>
              {report.area} · {report.summary}
            </Muted>
            {report.status === "submitted" ? (
              <Button label="Mark under review" onPress={() => markReviewed(report.id)} />
            ) : null}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
