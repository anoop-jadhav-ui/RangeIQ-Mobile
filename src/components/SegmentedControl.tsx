import React from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { borderRadius, colors, spacing } from "../theme";

interface SegmentedControlOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string | number> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/**
 * Reusable segmented control component for selecting between options
 * Used for trip settings like drive mode, HVAC mode, terrain type, etc.
 */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  label,
  style,
  disabled = false,
  accessibilityLabel,
}: SegmentedControlProps<T>) {
  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.segmentContainer}>
        {options.map((option) => {
          const isSelected = value === option.value;
          return (
            <TouchableOpacity
              key={String(option.value)}
              style={[
                styles.segment,
                isSelected && styles.segmentSelected,
                disabled && styles.segmentDisabled,
              ]}
              onPress={() => !disabled && onChange(option.value)}
              disabled={disabled}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`${
                accessibilityLabel || label || "Option"
              }: ${option.label}`}
              accessibilityState={{ selected: isSelected, disabled }}
            >
              <Text
                style={[
                  styles.segmentText,
                  isSelected && styles.segmentTextSelected,
                  disabled && styles.segmentTextDisabled,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  segmentContainer: {
    flexDirection: "row",
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.lg,
    padding: spacing.xs,
  },
  segment: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: "center",
    borderRadius: borderRadius.md,
  },
  segmentSelected: {
    backgroundColor: colors.blue,
  },
  segmentDisabled: {
    opacity: 0.5,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: colors.textSecondary,
  },
  segmentTextSelected: {
    color: colors.backgroundSecondary,
  },
  segmentTextDisabled: {
    color: colors.gray2,
  },
});
