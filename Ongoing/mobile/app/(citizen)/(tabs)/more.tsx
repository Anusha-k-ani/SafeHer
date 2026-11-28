import { Redirect } from "expo-router";

/** Legacy route — Profile is now a primary tab. */
export default function MoreLegacyRedirect() {
  return <Redirect href="/(citizen)/(tabs)/profile" />;
}
