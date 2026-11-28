import { StyleSheet, View } from "react-native";
import { SurakshaMap } from "@/components/SurakshaMap";
import { colors } from "@/constants/theme";

export default function CitizenMap() {
  return (
    <View style={styles.root}>
      <SurakshaMap title="Safety map" includeOps={false} includeHotspots />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
