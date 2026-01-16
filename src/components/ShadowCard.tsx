import React from "react";
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { borderRadius, colors, spacing } from "../theme";

interface ShadowCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: "default" | "large" | "small";
}

/**
 * Reusable card component with consistent shadow styling across iOS and Android
 */
export function ShadowCard({
  children,
  style,
  variant = "default",
}: ShadowCardProps) {
  const borderRadiusValue =
    variant === "large" ? borderRadius.xxl : borderRadius.xl;
  const paddingValue = variant === "small" ? spacing.md : spacing.lg;

  return (
    <View
      style={[
        styles.card,
        shadowStyle,
        { borderRadius: borderRadiusValue, padding: paddingValue },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const shadowStyle = Platform.select({
  ios: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  android: {
    elevation: 3,
  },
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.backgroundSecondary,
  },
});

// Export shadow style for use in other components that need custom styling
export const cardShadow = shadowStyle;
