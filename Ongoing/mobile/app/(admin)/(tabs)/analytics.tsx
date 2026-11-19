import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Card, ErrorText, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fetchAnalysis, fetchReports, fetchSos } from "@/lib/suraksha";

export default function AnalyticsScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState("");
  const [reports, setReports] = useState(0);
  const [sos, setSos] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void Promise.all([fetchReports(), fetchSos(), fetchAnalysis("summary").catch(() => null)])
        .then(([r, s, analysis]) => {
          setReports(r.reports.length);
          setSos(s.alerts.length);
          setSummary(analysis ? JSON.stringify(analysis, null, 2).slice(0, 3000) : "No summary analysis file.");
        })
        .catch((err: unknown) => setError(err instanceof ApiError ? err.message : "Failed"))
        .finally(() => setLoading(false));
    }, []),
  );

  if (loading) return <LoadingBlock />;
  return (
    <Screen>
      <Title>Analytics</Title>
      <ErrorText>{error}</ErrorText>
      <Card>
        <Muted>Reports in store</Muted>
        <Title>{String(reports)}</Title>
      </Card>
      <Card>
        <Muted>SOS alerts</Muted>
        <Title>{String(sos)}</Title>
      </Card>
      <Card>
        <Muted>Analysis summary</Muted>
        <Muted>{summary}</Muted>
      </Card>
    </Screen>
  );
}
