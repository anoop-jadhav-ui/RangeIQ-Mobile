import React, { useEffect, useRef } from "react";
import { Animated, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { borderRadius, colors, spacing } from "../theme";

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Skeleton loader component with shimmer animation
 */
export function Skeleton({
  width = "100%",
  height = 20,
  borderRadius: radius = borderRadius.md,
  style,
}: SkeletonProps) {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width as any,
          height,
          borderRadius: radius,
          opacity,
        },
        style,
      ]}
    />
  );
}

/**
 * Skeleton for a text line
 */
export function SkeletonText({
  width = "80%",
  height = 16,
  style,
}: SkeletonProps) {
  return (
    <Skeleton
      width={width}
      height={height}
      borderRadius={borderRadius.sm}
      style={style}
    />
  );
}

/**
 * Skeleton for circular elements (icons, avatars)
 */
export function SkeletonCircle({
  size = 40,
  style,
}: {
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Skeleton
      width={size}
      height={size}
      borderRadius={size / 2}
      style={style}
    />
  );
}

/**
 * Weather card skeleton
 */
export function WeatherSkeleton() {
  return (
    <View style={skeletonStyles.weatherContainer}>
      <View style={skeletonStyles.weatherMain}>
        <SkeletonCircle size={56} />
        <View style={skeletonStyles.weatherInfo}>
          <Skeleton width={60} height={28} />
          <Skeleton width={100} height={14} style={{ marginTop: 4 }} />
        </View>
      </View>
      <View style={skeletonStyles.weatherDetails}>
        <Skeleton width={50} height={16} />
        <Skeleton width={60} height={16} style={{ marginTop: spacing.sm }} />
      </View>
    </View>
  );
}

/**
 * Route loading skeleton
 */
export function RouteLoadingSkeleton() {
  return (
    <View style={skeletonStyles.routeContainer}>
      {/* Summary card skeleton */}
      <View style={skeletonStyles.summaryCard}>
        <View style={skeletonStyles.summaryHeader}>
          <View style={{ flex: 1 }}>
            <Skeleton width="70%" height={20} />
            <Skeleton width="50%" height={14} style={{ marginTop: 8 }} />
          </View>
          <SkeletonCircle size={56} />
        </View>
        <View style={skeletonStyles.statsRow}>
          <View style={skeletonStyles.statItem}>
            <Skeleton width={40} height={24} />
            <Skeleton width={60} height={12} style={{ marginTop: 4 }} />
          </View>
          <View style={skeletonStyles.statItem}>
            <Skeleton width={50} height={24} />
            <Skeleton width={70} height={12} style={{ marginTop: 4 }} />
          </View>
          <View style={skeletonStyles.statItem}>
            <Skeleton width={40} height={24} />
            <Skeleton width={50} height={12} style={{ marginTop: 4 }} />
          </View>
        </View>
      </View>

      {/* Energy breakdown skeleton */}
      <View style={skeletonStyles.energyCard}>
        <Skeleton
          width={120}
          height={16}
          style={{ marginBottom: spacing.md }}
        />
        <Skeleton width="100%" height={8} borderRadius={4} />
        <View style={skeletonStyles.energyLabels}>
          <Skeleton width={60} height={12} />
          <Skeleton width={80} height={12} />
        </View>
      </View>

      {/* Impact factors skeleton */}
      <View style={skeletonStyles.impactCard}>
        <Skeleton
          width={140}
          height={16}
          style={{ marginBottom: spacing.md }}
        />
        {[1, 2, 3].map((i) => (
          <View key={i} style={skeletonStyles.impactRow}>
            <View style={{ flex: 1 }}>
              <Skeleton width="60%" height={14} />
              <Skeleton width="80%" height={12} style={{ marginTop: 4 }} />
            </View>
            <Skeleton width={40} height={16} />
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Search results skeleton
 */
export function SearchResultsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={skeletonStyles.searchResultItem}>
          <SkeletonCircle size={40} />
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Skeleton width="70%" height={16} />
            <Skeleton width="90%" height={12} style={{ marginTop: 4 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: colors.gray5,
  },
});

const skeletonStyles = StyleSheet.create({
  weatherContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing.lg,
  },
  weatherMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  weatherInfo: {
    gap: 4,
  },
  weatherDetails: {
    alignItems: "flex-end",
  },
  routeContainer: {
    gap: spacing.md,
  },
  summaryCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statItem: {
    alignItems: "center",
  },
  energyCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  energyLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  impactCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  impactRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
});
