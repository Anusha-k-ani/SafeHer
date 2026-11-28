import { Platform, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

/** Renders Leaflet HTML: iframe on web (RN WebView is unreliable there), WebView on native. */
export function LeafletMapFrame({ html }: { html: string }) {
  if (!html) return <View style={styles.fill} />;

  if (Platform.OS === "web") {
    return (
      <View style={styles.fill}>
        <View
          // react-native-web accepts iframe via createElement; keep as any for RN types.
          {...({
            accessibilityRole: "none",
          } as object)}
          style={styles.fill}
        >
          {createWebIframe(html)}
        </View>
      </View>
    );
  }

  return (
    <WebView
      originWhitelist={["*"]}
      source={{ html, baseUrl: "https://localhost" }}
      style={styles.fill}
      javaScriptEnabled
      domStorageEnabled
      setSupportMultipleWindows={false}
      mixedContentMode="always"
      allowFileAccess
      allowUniversalAccessFromFileURLs
    />
  );
}

function createWebIframe(html: string) {
  // Avoid JSX iframe typing issues under react-native.
  const React = require("react") as typeof import("react");
  return React.createElement("iframe", {
    title: "Suraksha map",
    srcDoc: html,
    style: {
      border: "0",
      width: "100%",
      height: "100%",
      display: "block",
      position: "absolute",
      inset: 0,
    },
  });
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 280, backgroundColor: "#EEF4F8", position: "relative" },
});
