import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { RangeRing, Card, StatCard } from "../components";
import { useVehicleStore } from "../store";
import { getSimpleRangeEstimate } from "../types/vehicle";
import { colors, spacing } from "../theme";

export function DashboardScreen() {
  const navigation = useNavigation<any>();
  const vehicle = useVehicleStore();
  const predictedRange = getSimpleRangeEstimate(vehicle);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appTitle}>RangeIQ</Text>
            <Text style={styles.vehicleName}>{vehicle.variant.fullName}</Text>
            <Text style={styles.batteryInfo}>
              {vehicle.variant.batteryCapacity} kWh Battery
            </Text>
          </View>
          <TouchableOpacity
            style={styles.obdButton}
            onPress={() => {}}
          >
            <Ionicons name="hardware-chip-outline" size={18} color={colors.blue} />
            <Text style={styles.obdButtonText}>Connect OBD</Text>
          </TouchableOpacity>
        </View>

        {/* Range Ring Card */}
        <Card style={styles.rangeCard}>
          <View style={styles.rangeRingContainer}>
            <RangeRing
              currentSoC={vehicle.currentSoC}
              predictedRange={predictedRange}
              maxRange={vehicle.variant.realWorldRange}
              size={200}
            />
          </View>

          <TouchableOpacity
            style={styles.planTripButton}
            onPress={() => navigation.navigate("Route")}
          >
            <Ionicons name="navigate" size={18} color="#FFF" />
            <Text style={styles.planTripText}>Plan Trip</Text>
          </TouchableOpacity>
        </Card>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <StatCard
              icon={<Ionicons name="battery-full" size={22} color={colors.green} />}
              label="Health"
              value={`${vehicle.batteryHealth}%`}
            />
          </View>
          <View style={styles.statItem}>
            <StatCard
              icon={<Ionicons name="thermometer" size={22} color={colors.orange} />}
              label="Batt Temp"
              value={`${vehicle.batteryTemperature}°C`}
            />
          </View>
          <View style={styles.statItem}>
            <StatCard
              icon={<Ionicons name="flash" size={22} color={colors.blue} />}
              label="Regen"
              value={`L${vehicle.regenLevel.level}`}
            />
          </View>
        </View>

        {/* Last Synced Message */}
        {!vehicle.isConnected && (
          <Text style={styles.lastSyncedText}>
            Showing last synced data • Connect OBD for live updates
          </Text>
        )}

        {/* Weather Card Placeholder */}
        <Card style={styles.weatherCard}>
          <View style={styles.weatherContent}>
            <Ionicons name="sunny" size={32} color={colors.yellow} />
            <View style={styles.weatherInfo}>
              <View style={styles.weatherRow}>
                <Ionicons name="thermometer" size={18} color={colors.orange} />
                <Text style={styles.weatherValue}>28°C</Text>
                <Ionicons name="flag" size={18} color={colors.teal} style={{ marginLeft: 16 }} />
                <Text style={styles.weatherValue}>12 km/h</Text>
              </View>
              <Text style={styles.weatherImpact}>Optimal conditions</Text>
            </View>
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundPrimary,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.lg,
  },
  appTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.blue,
    marginBottom: 4,
  },
  vehicleName: {
    fontSize: 22,
    fontWeight: "bold",
    color: colors.textPrimary,
  },
  batteryInfo: {
    fontSize: 14,
    color: colors.gray1,
    marginTop: 2,
  },
  obdButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${colors.blue}15`,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  obdButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.blue,
  },
  rangeCard: {
    alignItems: "center",
    paddingVertical: 24,
  },
  rangeRingContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  planTripButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.blue,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 20,
    gap: 8,
  },
  planTripText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFF",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: spacing.lg,
  },
  statItem: {
    flex: 1,
  },
  lastSyncedText: {
    fontSize: 12,
    color: colors.gray1,
    textAlign: "center",
    marginTop: spacing.md,
  },
  weatherCard: {
    marginTop: spacing.lg,
  },
  weatherContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  weatherInfo: {
    flex: 1,
  },
  weatherRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  weatherValue: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  weatherImpact: {
    fontSize: 14,
    color: colors.gray1,
    marginTop: 4,
  },
});
