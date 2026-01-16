import { RangeRing } from "@/src/components";
import { useWeather } from "@/src/hooks";
import { useVehicleStore } from "@/src/store";
import { borderRadius, colors, spacing } from "@/src/theme";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef } from "react";
import {
  Alert,
  Animated,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const vehicle = useVehicleStore();
  const {
    weather,
    isLoading: weatherLoading,
    refresh: refreshWeather,
  } = useWeather({
    autoFetch: true,
    refreshInterval: 10 * 60 * 1000, // Refresh every 10 minutes
  });

  // Spinning animation for weather refresh icon
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (weatherLoading) {
      Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      spinAnim.setValue(0);
    }
  }, [weatherLoading, spinAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // Memoize estimated range calculation
  const estimatedRange = useMemo(() => {
    const batteryCapacity =
      vehicle.variant.realWorldRange > 0 ? vehicle.variant.realWorldRange : 200;
    const batteryHealth =
      vehicle.batteryHealth > 0 ? vehicle.batteryHealth : 100;
    return Math.round(
      (vehicle.currentSoC / 100) * batteryCapacity * (batteryHealth / 100)
    );
  }, [
    vehicle.currentSoC,
    vehicle.variant.realWorldRange,
    vehicle.batteryHealth,
  ]);

  // Get time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  };

  const formatLastSynced = () => {
    if (!vehicle.lastSyncedAt) return "Never synced";
    const date = new Date(vehicle.lastSyncedAt);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24)
      return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  };

  const handleOBDConnect = () => {
    if (vehicle.isConnected) {
      Alert.alert(
        "Disconnect OBD",
        "Are you sure you want to disconnect from the OBD device?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Disconnect",
            style: "destructive",
            onPress: () => vehicle.setConnected(false),
          },
        ]
      );
    } else {
      Alert.alert("Connect OBD", "Simulating OBD connection...", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Connect",
          onPress: () => {
            vehicle.syncFromOBD();
            Alert.alert("Success", "Connected to OBD device and synced data!");
          },
        },
      ]);
    }
  };

  const handleQuickAction = (action: string) => {
    switch (action) {
      case "Plan Trip":
        router.push("/(tabs)/route");
        break;
      case "Charging":
        Alert.alert(
          "Charging Stations",
          "Finding nearby charging stations...\n\nThis feature will show EV charging stations near you."
        );
        break;
      case "Stats":
        Alert.alert(
          "Trip Statistics",
          `Odometer: ${vehicle.odometer} km\nEfficiency: ${
            vehicle.variant.efficiency
          } Wh/km\nBattery Health: ${
            vehicle.batteryHealth
          }%\nLifetime Range: ~${Math.round(
            (vehicle.odometer / vehicle.variant.efficiency) * 1000
          )} kWh consumed`
        );
        break;
      case "Settings":
        router.push("/(tabs)/settings");
        break;
    }
  };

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

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: 100 + insets.bottom,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.vehicleName}>{vehicle.variant.name}</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.obdButton,
              shadowStyle,
              vehicle.isConnected && styles.obdButtonConnected,
            ]}
            onPress={handleOBDConnect}
            activeOpacity={0.7}
          >
            <Ionicons
              name={vehicle.isConnected ? "bluetooth" : "bluetooth-outline"}
              size={20}
              color={vehicle.isConnected ? colors.white : colors.blue}
            />
            <Text
              style={[
                styles.obdButtonText,
                vehicle.isConnected && styles.obdButtonTextConnected,
              ]}
            >
              {vehicle.isConnected ? "Connected" : "Connect OBD"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* OBD Status Message */}
        {!vehicle.isConnected && (
          <View style={styles.obdStatusBanner}>
            <Ionicons
              name="information-circle"
              size={18}
              color={colors.orange}
            />
            <Text style={styles.obdStatusText}>
              Showing cached data • Last synced: {formatLastSynced()}
            </Text>
          </View>
        )}

        {/* Hero Range Card */}
        <View style={[styles.heroCard, shadowStyle]}>
          <RangeRing
            currentRange={estimatedRange}
            maxRange={vehicle.variant.realWorldRange}
            currentSoC={vehicle.currentSoC}
            size={220}
            strokeWidth={16}
          />
          <Text style={styles.heroSubtext}>
            of {vehicle.variant.realWorldRange} km max range
          </Text>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, shadowStyle]}>
            <View
              style={[
                styles.statIconContainer,
                { backgroundColor: colors.teal + "15" },
              ]}
            >
              <Ionicons name="battery-charging" size={20} color={colors.teal} />
            </View>
            <Text style={styles.statValue}>{vehicle.currentSoC}%</Text>
            <Text style={styles.statLabel}>Charge</Text>
          </View>
          <View style={[styles.statCard, shadowStyle]}>
            <View
              style={[
                styles.statIconContainer,
                { backgroundColor: colors.green + "15" },
              ]}
            >
              <Ionicons name="heart" size={20} color={colors.green} />
            </View>
            <Text style={styles.statValue}>{vehicle.batteryHealth}%</Text>
            <Text style={styles.statLabel}>Health</Text>
          </View>
          <View style={[styles.statCard, shadowStyle]}>
            <View
              style={[
                styles.statIconContainer,
                { backgroundColor: colors.orange + "15" },
              ]}
            >
              <Ionicons name="thermometer" size={20} color={colors.orange} />
            </View>
            <Text style={styles.statValue}>{vehicle.batteryTemperature}°</Text>
            <Text style={styles.statLabel}>Temp</Text>
          </View>
        </View>

        {/* Weather Card */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionHeaderTitle}>Conditions</Text>
          <TouchableOpacity
            onPress={refreshWeather}
            accessibilityLabel="Refresh weather"
            accessibilityRole="button"
            disabled={weatherLoading}
          >
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Ionicons
                name="sync"
                size={18}
                color={weatherLoading ? colors.blue : colors.textSecondary}
              />
            </Animated.View>
          </TouchableOpacity>
        </View>
        <View style={[styles.weatherCard, shadowStyle]}>
          {weather ? (
            <>
              <View style={styles.weatherMain}>
                <View
                  style={[
                    styles.weatherIconContainer,
                    { backgroundColor: colors.orange + "15" },
                  ]}
                >
                  <Ionicons
                    name={weather.icon as any}
                    size={28}
                    color={colors.orange}
                  />
                </View>
                <View style={styles.weatherInfo}>
                  <Text style={styles.weatherTemp}>
                    {weather.temperature}°C
                  </Text>
                  <Text style={styles.weatherDesc}>{weather.condition}</Text>
                </View>
              </View>
              <View style={styles.weatherDetails}>
                <View style={styles.weatherDetailItem}>
                  <Ionicons name="water" size={16} color={colors.blue} />
                  <Text style={styles.weatherDetailText}>
                    {weather.humidity}%
                  </Text>
                </View>
                <View style={styles.weatherDetailItem}>
                  <Ionicons name="flag" size={16} color={colors.teal} />
                  <Text style={styles.weatherDetailText}>
                    {weather.windSpeed} km/h
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <Text style={styles.weatherErrorText}>Unable to load weather</Text>
          )}
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {[
            { icon: "navigate", label: "Plan Trip", color: colors.blue },
            { icon: "flash", label: "Charging", color: colors.teal },
            { icon: "analytics", label: "Stats", color: colors.purple },
            { icon: "settings", label: "Settings", color: colors.gray1 },
          ].map((action) => (
            <TouchableOpacity
              key={action.label}
              style={[styles.actionCard, shadowStyle]}
              activeOpacity={0.7}
              onPress={() => handleQuickAction(action.label)}
            >
              <View
                style={[
                  styles.actionIconContainer,
                  { backgroundColor: action.color + "15" },
                ]}
              >
                <Ionicons
                  name={action.icon as any}
                  size={24}
                  color={action.color}
                />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Vehicle Info */}
        <Text style={styles.sectionTitle}>Vehicle</Text>
        <View style={[styles.vehicleInfoCard, shadowStyle]}>
          <View style={styles.vehicleInfoRow}>
            <Text style={styles.vehicleInfoLabel}>Model</Text>
            <Text style={styles.vehicleInfoValue}>{vehicle.variant.name}</Text>
          </View>
          <View style={styles.vehicleInfoDivider} />
          <View style={styles.vehicleInfoRow}>
            <Text style={styles.vehicleInfoLabel}>Battery</Text>
            <Text style={styles.vehicleInfoValue}>
              {vehicle.variant.batteryCapacity} kWh
            </Text>
          </View>
          <View style={styles.vehicleInfoDivider} />
          <View style={styles.vehicleInfoRow}>
            <Text style={styles.vehicleInfoLabel}>Range</Text>
            <Text style={styles.vehicleInfoValue}>
              {vehicle.variant.realWorldRange} km
            </Text>
          </View>
          <View style={styles.vehicleInfoDivider} />
          <View style={styles.vehicleInfoRow}>
            <Text style={styles.vehicleInfoLabel}>Regen</Text>
            <Text style={styles.vehicleInfoValue}>
              {vehicle.regenLevel.label}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundPrimary,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  greeting: {
    fontSize: 14,
    color: colors.textSecondary,
    letterSpacing: 0.3,
  },
  vehicleName: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  obdButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.backgroundSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.blue,
  },
  obdButtonConnected: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  obdButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.blue,
  },
  obdButtonTextConnected: {
    color: colors.white,
  },
  obdStatusBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.orange + "15",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  obdStatusText: {
    flex: 1,
    fontSize: 13,
    color: colors.orange,
    fontWeight: "500",
  },
  heroCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xxl,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: "center",
  },
  heroSubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    alignItems: "center",
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  weatherCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  weatherMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  weatherIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  weatherInfo: {},
  weatherTemp: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  weatherDesc: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  weatherDetails: {
    gap: spacing.sm,
  },
  weatherDetailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  weatherDetailText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  actionCard: {
    width: "48%",
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: "center",
    flexGrow: 1,
  },
  actionIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  vehicleInfoCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  vehicleInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  vehicleInfoDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
  },
  vehicleInfoLabel: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  vehicleInfoValue: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionHeaderTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  weatherLoadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  weatherLoadingText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  weatherErrorText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    paddingVertical: spacing.lg,
  },
});
