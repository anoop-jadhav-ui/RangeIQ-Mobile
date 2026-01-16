import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme";

interface RangeRingProps {
  currentRange: number;
  maxRange: number;
  currentSoC: number;
  size?: number;
  strokeWidth?: number;
  isCharging?: boolean;
}

export function RangeRing({
  currentRange,
  maxRange,
  currentSoC,
  size = 220,
  strokeWidth = 14,
  isCharging = false,
}: RangeRingProps) {
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(currentRange / maxRange, 1);
  const strokeDashoffset = circumference - progress * circumference;

  const getColor = (range: number, max: number) => {
    const percent = (range / max) * 100;
    if (percent >= 60) return colors.green;
    if (percent >= 40) return "#30D158";
    if (percent >= 25) return colors.yellow;
    if (percent >= 10) return colors.orange;
    return colors.red;
  };

  const ringColor = getColor(currentRange, maxRange);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Background Ring */}
      <Svg width={size} height={size} style={styles.ring}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={colors.gray5}
          strokeWidth={strokeWidth}
        />
      </Svg>

      {/* Progress Ring */}
      <Svg width={size} height={size} style={styles.ring}>
        <Defs>
          <LinearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={ringColor} />
            <Stop offset="100%" stopColor={ringColor} stopOpacity={0.7} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          rotation={-90}
          origin={`${center}, ${center}`}
        />
      </Svg>

      {/* Center Content - Range displayed INSIDE the ring */}
      <View style={styles.centerContent}>
        <Text style={styles.rangeValue}>{currentRange}</Text>
        <Text style={styles.rangeUnit}>km</Text>
        <View style={styles.socPill}>
          <View style={[styles.socDot, { backgroundColor: ringColor }]} />
          <Text style={styles.socText}>
            {currentSoC}%{isCharging ? " ⚡" : ""}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    position: "absolute",
  },
  centerContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  rangeValue: {
    fontSize: 52,
    fontWeight: "700",
    color: colors.textPrimary,
    letterSpacing: -2,
  },
  rangeUnit: {
    fontSize: 18,
    fontWeight: "500",
    color: colors.gray1,
    marginTop: -6,
  },
  socPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.gray6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 12,
    gap: 6,
  },
  socDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  socText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.gray1,
  },
});
