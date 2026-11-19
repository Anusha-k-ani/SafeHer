import { useState } from "react";
import { ScrollView } from "react-native";
import { Button, Card, Field, Muted, Pill, Screen, Stat, Title } from "@/components/ui";

type DemoReport = { id: string; category: string; area: string; status: string; summary: string };

const INITIAL: DemoReport[] = [
  { id: "DEMO-104", category: "Streetlight concern", area: "Jayanagar", status: "under_review", summary: "A streetlight near a public walkway needs attention." },
  { id: "DEMO-098", category: "Unsafe feeling", area: "Indiranagar", status: "verified", summary: "A sample report showing how an update appears." },
];

export default function CitizenDemoScreen() {
  const [reports, setReports] = useState(INITIAL);
  const [category, setCategory] = useState("Unsafe feeling");
  const [summary, setSummary] = useState("");
  const [notice, setNotice] = useState("");

  function addReport() {
    const text = summary.trim();
    if (!text) return;
    setReports((current) => [
      {
        id: `DEMO-${String(300 + current.length).padStart(3, "0")}`,
        category,
        area: "Sample location",
        status: "submitted",
        summary: text,
      },
      ...current,
    ]);
    setSummary("");
    setNotice("Sample report added to this demo page only.");
  }

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card>
          <Title>Citizen demo</Title>
          <Muted>Sample actions stay on this device and never create real reports or accounts.</Muted>
        </Card>
        <Stat label="Sample reports" value={reports.length} />
        <Card>
          <Field label="Category" value={category} onChangeText={setCategory} />
          <Field label="Summary" value={summary} onChangeText={setSummary} />
          <Button label="Add sample report" onPress={addReport} />
          {notice ? <Muted>{notice}</Muted> : null}
        </Card>
        {reports.map((report) => (
          <Card key={report.id}>
            <Pill label={report.status} tone="neutral" />
            <Title>{report.category}</Title>
            <Muted>
              {report.area} · {report.summary}
            </Muted>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
