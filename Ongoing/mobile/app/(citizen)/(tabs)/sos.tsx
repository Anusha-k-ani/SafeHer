import { Redirect } from "expo-router";

/** Legacy route — Risk Alerts live on the Alerts tab; SOS is under Emergency. */
export default function SosLegacyRedirect() {
  return <Redirect href="/(citizen)/(tabs)/alerts" />;
}
