import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "../components";
import { useVehicleStore } from "../store";
import { getSimpleRangeEstimate } from "../types/vehicle";
import { colors, spacing, borderRadius } from "../theme";

export function RouteScreen() {
  const vehicle = useVehicleStore();
  const predictedRange = getSimpleRangeEstimate(vehicle);
  
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [routeResult, setRouteResult] = useState<{
    distance: number;
    duration: number;
    energyRequired: number;
    canComplete: boolean;
  } | null>(null);

  const handleCalculateRoute = () => {
    if (!origin || !destination) return;

    // Mock route calculation
    const mockDistance = Math.floor(Math.random() * 200) + 50;
    const mockDuration = Math.floor(mockDistance * 1.5);
    const energyRequired = (mockDistance * vehicle.variant.efficiency) / 1000;
    const availableEnergy = (vehicle.currentSoC / 100) * vehicle.variant.batteryCapacity;
    const canComplete = availableEnergy >= energyRequired;

    setRouteResult({
      distance: mockDistance,
      duration: mockDuration,
      energyRequired,
      canComplete,
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <Text style={styles.screenTitle}>Plan Route</Text>

          {/* Input Card */}
          <Card style={styles.inputCard}>
            <View style={styles.inputGroup}>
              <View style={styles.inputRow}>
                <View style={[styles.inputDot, { backgroundColor: colors.green }]} />
                <TextInput
                  style={styles.input}
                  placeholder="Starting point"
                  placeholderTextColor={colors.gray1}
                  value={origin}
                  onChangeText={setOrigin}
                />
              </View>
              <View style={styles.inputDivider} />
              <View style={styles.inputRow}>
                <View style={[styles.inputDot, { backgroundColor: colors.red }]} />
                <TextInput
                  style={styles.input}
                  placeholder="Destination"
                  placeholderTextColor={colors.gray1}
                  value={destination}
                  onChangeText={setDestination}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.calculateButton,
                (!origin || !destination) && styles.calculateButtonDisabled,
              ]}
              onPress={handleCalculateRoute}
              disabled={!origin || !destination}
            >
              <Ionicons name="navigate" size={18} color="#FFF" />
              <Text style={styles.calculateButtonText}>Calculate Route</Text>
            </TouchableOpacity>
          </Card>

          {/* Vehicle Status Summary */}
          <Card style={styles.statusCard}>
            <Text style={styles.statusTitle}>Current Status</Text>
            <View style={styles.statusRow}>
              <View style={styles.statusItem}>
                <Ionicons name="battery-half" size={24} color={colors.green} />
                <Text style={styles.statusValue}>{vehicle.currentSoC}%</Text>
                <Text style={styles.statusLabel}>Battery</Text>
              </View>
              <View style={styles.statusItem}>
                <Ionicons name="speedometer" size={24} color={colors.blue} />
                <Text style={styles.statusValue}>{predictedRange} km</Text>
                <Text style={styles.statusLabel}>Range</Text>
              </View>
              <View style={styles.statusItem}>
                <Ionicons name="flash" size={24} color={colors.orange} />
                <Text style={styles.statusValue}>{vehicle.variant.efficiency}</Text>
                <Text style={styles.statusLabel}>Wh/km</Text>
              </View>
            </View>
          </Card>

          {/* Route Result */}
          {routeResult && (
            <Card style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Ionicons
                  name={routeResult.canComplete ? "checkmark-circle" : "warning"}
                  size={32}
                  color={routeResult.canComplete ? colors.green : colors.orange}
                />
                <Text
                  style={[
                    styles.resultTitle,
                    { color: routeResult.canComplete ? colors.green : colors.orange },
                  ]}
                >
                  {routeResult.canComplete
                    ? "Trip is possible!"
                    : "May need charging"}
                </Text>
              </View>

              <View style={styles.resultGrid}>
                <View style={styles.resultItem}>
                  <Ionicons name="location" size={20} color={colors.blue} />
                  <Text style={styles.resultValue}>{routeResult.distance} km</Text>
                  <Text style={styles.resultLabel}>Distance</Text>
                </View>
                <View style={styles.resultItem}>
                  <Ionicons name="time" size={20} color={colors.purple} />
                  <Text style={styles.resultValue}>
                    {formatDuration(routeResult.duration)}
                  </Text>
                  <Text style={styles.resultLabel}>Duration</Text>
                </View>
                <View style={styles.resultItem}>
                  <Ionicons name="battery-charging" size={20} color={colors.green} />
                  <Text style={styles.resultValue}>
                    {routeResult.energyRequired.toFixed(1)} kWh
                  </Text>
                  <Text style={styles.resultLabel}>Energy</Text>
                </View>
                <View style={styles.resultItem}>
                  <Ionicons name="battery-half" size={20} color={colors.orange} />
                  <Text style={styles.resultValue}>
                    {Math.max(
                      0,
                      vehicle.currentSoC -
                        (routeResult.energyRequired / vehicle.variant.batteryCapacity) * 100
                    ).toFixed(0)}
                    %
                  </Text>
                  <Text style={styles.resultLabel}>Arrival SoC</Text>
                </View>
              </View>

              {!routeResult.canComplete && (
                <TouchableOpacity style={styles.findChargersButton}>
                  <Ionicons name="flash" size={18} color="#FFF" />
                  <Text style={styles.findChargersText}>Find Chargers Along Route</Text>
                </TouchableOpacity>
              )}
            </Card>
          )}

          {/* Quick Destinations */}
          <Card style={styles.quickCard}>
            <Text style={styles.quickTitle}>Quick Destinations</Text>
            <View style={styles.quickGrid}>
              {[
                { icon: "home", label: "Home" },
                { icon: "briefcase", label: "Work" },
                { icon: "flash", label: "Charger" },
                { icon: "location", label: "Recent" },
              ].map((item) => (
                <TouchableOpacity
                  key={item.label}
                  style={styles.quickItem}
                  onPress={() => setDestination(item.label)}
                >
                  <View style={styles.quickIconContainer}>
                    <Ionicons name={item.icon as any} size={24} color={colors.blue} />
                  </View>
                  <Text style={styles.quickLabel}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingBottom: 100,
  },
  screenTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: spacing.xl,
  },
  inputCard: {
    padding: 0,
  },
  inputGroup: {
    padding: spacing.md,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  inputDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
    paddingVertical: 12,
  },
  inputDivider: {
    height: 1,
    backgroundColor: colors.separator,
    marginLeft: 24,
    marginVertical: 4,
  },
  calculateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blue,
    paddingVertical: 14,
    borderBottomLeftRadius: borderRadius.lg,
    borderBottomRightRadius: borderRadius.lg,
    gap: 8,
  },
  calculateButtonDisabled: {
    backgroundColor: colors.gray1,
    opacity: 0.6,
  },
  calculateButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFF",
  },
  statusCard: {
    marginTop: spacing.lg,
  },
  statusTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray1,
    marginBottom: spacing.md,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statusItem: {
    alignItems: "center",
    gap: 4,
  },
  statusValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.textPrimary,
  },
  statusLabel: {
    fontSize: 12,
    color: colors.gray1,
  },
  resultCard: {
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.separator,
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: spacing.lg,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  resultGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  resultItem: {
    width: "45%",
    alignItems: "center",
    backgroundColor: colors.backgroundSecondary,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: 4,
  },
  resultValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.textPrimary,
  },
  resultLabel: {
    fontSize: 12,
    color: colors.gray1,
  },
  findChargersButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.orange,
    paddingVertical: 12,
    borderRadius: borderRadius.lg,
    marginTop: spacing.lg,
    gap: 8,
  },
  findChargersText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFF",
  },
  quickCard: {
    marginTop: spacing.lg,
  },
  quickTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.gray1,
    marginBottom: spacing.md,
  },
  quickGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  quickItem: {
    alignItems: "center",
    gap: 8,
  },
  quickIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: `${colors.blue}15`,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: {
    fontSize: 12,
    color: colors.textPrimary,
  },
});
