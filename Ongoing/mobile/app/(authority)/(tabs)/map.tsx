import { StyleSheet, View } from "react-native";
import { SurakshaMap } from "@/components/SurakshaMap";
import { colors } from "@/constants/theme";

export default function AuthorityMap() {
  return (
    <View style={styles.root}>
      <SurakshaMap title="Authority map" includeOps />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
