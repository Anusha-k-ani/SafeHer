import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { colors, radii, shadow } from "@/constants/theme";

type Props = {
  title: string;
  body?: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof FontAwesome>["name"];
  image?: number | { uri: string };
  accent?: string;
  /** full = wide list card; grid = half-width tile */
  variant?: "full" | "grid";
  index?: number;
};

/** Action card with full uncropped image (contain) + clear label panel. */
export function ActionTile({
  title,
  body,
  onPress,
  icon = "chevron-right",
  image,
  accent = colors.brand,
  variant = "full",
  index = 0,
}: Props) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(420)} style={variant === "grid" ? styles.gridItem : undefined}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.wrap, variant === "grid" && styles.wrapGrid, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        <View style={[styles.media, variant === "grid" && styles.mediaGrid, { backgroundColor: hexAlpha(accent, 0.08) }]}>
          {image ? (
            <Image source={image} style={styles.image} resizeMode="contain" />
          ) : (
            <View style={[styles.iconFallback, { backgroundColor: hexAlpha(accent, 0.14) }]}>
              <FontAwesome name={icon} size={22} color={accent} />
            </View>
          )}
        </View>
        <View style={styles.panel}>
          <View style={styles.panelTop}>
            <View style={[styles.dot, { backgroundColor: accent }]} />
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <FontAwesome name="chevron-right" size={11} color={colors.muted} />
          </View>
          {body ? (
            <Text style={styles.body} numberOfLines={2}>
              {body}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function hexAlpha(hex: string, alpha: number) {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) return `rgba(15,118,110,${alpha})`;
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

const styles = StyleSheet.create({
  gridItem: {
    width: "48%",
  },
  wrap: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginBottom: 12,
    ...shadow.card,
  },
  wrapGrid: {
    width: "100%",
    marginBottom: 0,
  },
  pressed: {
    opacity: 0.94,
    transform: [{ scale: 0.985 }],
  },
  media: {
    height: 148,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  mediaGrid: {
    height: 110,
    paddingHorizontal: 6,
    paddingTop: 8,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  iconFallback: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  panel: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  panelTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  body: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    paddingLeft: 16,
  },
});
