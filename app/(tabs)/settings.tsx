import {
  ListGroup,
  ListItem,
  ListPicker,
  ListSlider,
  ListToggle,
} from "@/src/components";
import { useVehicleStore } from "@/src/store";
import { borderRadius, colors, spacing } from "@/src/theme";
import { EV_VARIANTS, getVariantsByManufacturer } from "@/src/types/vehicle";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const manufacturers = Object.keys(EV_VARIANTS) as (keyof typeof EV_VARIANTS)[];
const manufacturerOptions = manufacturers.map((m) => ({
  key: m,
  label: m,
}));

const regenOptions = [
  { key: "0", label: "Level 0 (Off)" },
  { key: "1", label: "Level 1 (Low)" },
  { key: "2", label: "Level 2 (Medium)" },
  { key: "3", label: "Level 3 (High)" },
];

const driveModeOptions = [
  { key: "city", label: "City" },
  { key: "sport", label: "Sport" },
  { key: "eco", label: "Eco" },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const vehicle = useVehicleStore();
  const [manufacturer, setManufacturer] = useState<keyof typeof EV_VARIANTS>(
    vehicle.variant.manufacturer as keyof typeof EV_VARIANTS
  );
  const [isScanning, setIsScanning] = useState(false);
  const scanTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timeout on unmount to prevent memory leak
  useEffect(() => {
    return () => {
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current);
      }
    };
  }, []);

  const modelOptions = getVariantsByManufacturer(manufacturer).map((v) => ({
    key: v.id,
    label: v.name,
  }));

  const handleManufacturerChange = (key: string) => {
    const newMfr = key as keyof typeof EV_VARIANTS;
    setManufacturer(newMfr);
    const variants = getVariantsByManufacturer(newMfr);
    if (variants.length > 0) {
      vehicle.setVariant(variants[0]);
    }
  };

  const handleModelChange = (key: string) => {
    const variants = getVariantsByManufacturer(manufacturer);
    const selected = variants.find((v) => v.id === key);
    if (selected) {
      vehicle.setVariant(selected);
    }
  };

  const handleRegenChange = (key: string) => {
    const level = parseInt(key, 10);
    const labels: Record<number, string> = {
      0: "Off",
      1: "Low",
      2: "Medium",
      3: "High",
    };
    vehicle.setRegenLevel({ level, label: labels[level] || "Low" });
  };

  const handleDriveModeChange = (key: string) => {
    const labels: Record<string, string> = {
      city: "City",
      sport: "Sport",
      eco: "Eco",
    };
    vehicle.setDriveMode({
      mode: key as "city" | "sport" | "eco",
      label: labels[key] || "City",
    });
  };

  const handleScanDevices = () => {
    setIsScanning(true);

    // Clear any existing timeout
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
    }

    // Simulate scanning for 2 seconds
    scanTimeoutRef.current = setTimeout(() => {
      setIsScanning(false);
      Alert.alert("OBD Devices Found", "Select a device to connect:", [
        { text: "Cancel", style: "cancel" },
        {
          text: "OBD-II ELM327",
          onPress: () => {
            vehicle.syncFromOBD();
            Alert.alert(
              "Connected!",
              "Successfully connected to OBD-II ELM327 and synced vehicle data."
            );
          },
        },
        {
          text: "Vgate iCar Pro",
          onPress: () => {
            vehicle.syncFromOBD();
            Alert.alert(
              "Connected!",
              "Successfully connected to Vgate iCar Pro and synced vehicle data."
            );
          },
        },
      ]);
    }, 2000);
  };

  const handleDisconnect = () => {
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
        <Text style={styles.screenTitle}>Settings</Text>

        {/* OBD Connection Card */}
        <View style={[styles.obdCard, shadowStyle]}>
          <View style={styles.obdHeader}>
            <View
              style={[
                styles.obdStatusDot,
                {
                  backgroundColor: vehicle.isConnected
                    ? colors.green
                    : colors.gray3,
                },
              ]}
            />
            <View style={styles.obdInfo}>
              <Text style={styles.obdTitle}>OBD Connection</Text>
              <Text style={styles.obdStatus}>
                {vehicle.isConnected ? "Connected to OBD-II" : "Not connected"}
              </Text>
            </View>
          </View>
          {vehicle.isConnected ? (
            <View style={styles.obdActions}>
              <TouchableOpacity
                style={styles.obdSyncButton}
                onPress={() => {
                  vehicle.syncFromOBD();
                  Alert.alert(
                    "Synced!",
                    "Vehicle data has been updated from OBD."
                  );
                }}
              >
                <Ionicons name="sync" size={18} color={colors.blue} />
                <Text style={styles.obdSyncText}>Sync</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.obdDisconnectButton}
                onPress={handleDisconnect}
              >
                <Ionicons name="close-circle" size={18} color={colors.red} />
                <Text style={styles.obdDisconnectText}>Disconnect</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[
                styles.obdConnectButton,
                isScanning && styles.obdConnectButtonDisabled,
              ]}
              onPress={handleScanDevices}
              disabled={isScanning}
            >
              <Ionicons
                name={isScanning ? "bluetooth-outline" : "bluetooth"}
                size={18}
                color={colors.white}
              />
              <Text style={styles.obdConnectText}>
                {isScanning ? "Scanning..." : "Scan & Connect"}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <ListGroup header="Vehicle">
          <ListPicker
            label="Manufacturer"
            value={manufacturer}
            options={manufacturerOptions}
            onValueChange={handleManufacturerChange}
            icon={<Ionicons name="car-sport" size={22} color={colors.blue} />}
          />
          <ListPicker
            label="Model"
            value={vehicle.variant.id}
            options={modelOptions}
            onValueChange={handleModelChange}
            icon={<Ionicons name="car" size={22} color={colors.teal} />}
          />
        </ListGroup>

        <ListGroup header="Vehicle Specs">
          <ListItem
            label="Battery Capacity"
            value={`${vehicle.variant.batteryCapacity} kWh`}
            icon={
              <Ionicons name="battery-full" size={22} color={colors.teal} />
            }
          />
          <ListItem
            label="Real World Range"
            value={`${vehicle.variant.realWorldRange} km`}
            icon={<Ionicons name="speedometer" size={22} color={colors.blue} />}
          />
          <ListItem
            label="Efficiency"
            value={`${vehicle.variant.efficiency} Wh/km`}
            icon={<Ionicons name="flash" size={22} color={colors.blue} />}
          />
        </ListGroup>

        <ListGroup
          header="Battery Status"
          footer="Adjust values manually when OBD is not connected."
        >
          <ListSlider
            label="Current SoC"
            value={vehicle.currentSoC}
            minimumValue={0}
            maximumValue={100}
            step={1}
            unit="%"
            onValueChange={(val) => vehicle.setSoC(Math.round(val))}
            icon={
              <Ionicons name="battery-charging" size={22} color={colors.teal} />
            }
          />
          <ListSlider
            label="Battery Health"
            value={vehicle.batteryHealth}
            minimumValue={70}
            maximumValue={100}
            step={1}
            unit="%"
            onValueChange={(val) => vehicle.setBatteryHealth(Math.round(val))}
            icon={<Ionicons name="heart" size={22} color={colors.green} />}
          />
          <ListSlider
            label="Battery Temp"
            value={vehicle.batteryTemperature}
            minimumValue={-10}
            maximumValue={50}
            step={1}
            unit="°C"
            onValueChange={(val) =>
              vehicle.setBatteryTemperature(Math.round(val))
            }
            icon={
              <Ionicons name="thermometer" size={22} color={colors.orange} />
            }
          />
        </ListGroup>

        <ListGroup header="Driving Settings">
          <ListPicker
            label="Regen Braking"
            value={vehicle.regenLevel.level.toString()}
            options={regenOptions}
            onValueChange={handleRegenChange}
            icon={<Ionicons name="refresh" size={22} color={colors.green} />}
          />
          <ListPicker
            label="Drive Mode"
            value={vehicle.driveMode.mode}
            options={driveModeOptions}
            onValueChange={handleDriveModeChange}
            icon={
              <Ionicons
                name="speedometer-outline"
                size={22}
                color={colors.purple}
              />
            }
          />
        </ListGroup>

        <ListGroup header="Climate Control">
          <ListToggle
            label="Climate On"
            value={vehicle.isClimateOn}
            onValueChange={vehicle.setClimateOn}
            icon={<Ionicons name="snow" size={22} color={colors.teal} />}
          />
          {vehicle.isClimateOn && (
            <ListSlider
              label="Target Temp"
              value={vehicle.climateTemp}
              minimumValue={16}
              maximumValue={30}
              step={1}
              unit="°C"
              onValueChange={(val) => vehicle.setClimateTemp(Math.round(val))}
              icon={
                <Ionicons name="thermometer" size={22} color={colors.orange} />
              }
            />
          )}
        </ListGroup>

        <ListGroup header="About">
          <ListItem
            label="Version"
            value="1.0.0"
            icon={
              <Ionicons
                name="information-circle"
                size={22}
                color={colors.gray1}
              />
            }
          />
          <ListItem
            label="Help & Feedback"
            showChevron
            onPress={() =>
              Alert.alert("Help", "For support, visit rangeiq.app/help")
            }
            icon={<Ionicons name="help-circle" size={22} color={colors.blue} />}
          />
          <ListItem
            label="Reset All Settings"
            showChevron
            onPress={() => {
              Alert.alert(
                "Reset Settings",
                "This will reset all settings to default values. Are you sure?",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Reset",
                    style: "destructive",
                    onPress: () => {
                      vehicle.reset();
                      setManufacturer("Tata");
                      Alert.alert("Done", "All settings have been reset.");
                    },
                  },
                ]
              );
            }}
            icon={
              <Ionicons name="refresh-circle" size={22} color={colors.red} />
            }
          />
        </ListGroup>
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
  screenTitle: {
    fontSize: 34,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: spacing.lg,
    letterSpacing: -0.5,
  },
  obdCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  obdHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  obdStatusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.md,
  },
  obdInfo: {
    flex: 1,
  },
  obdTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  obdStatus: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  obdActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  obdSyncButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blue + "15",
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    gap: spacing.xs,
  },
  obdSyncText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.blue,
  },
  obdDisconnectButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.red + "15",
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    gap: spacing.xs,
  },
  obdDisconnectText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.red,
  },
  obdConnectButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blue,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
  },
  obdConnectButtonDisabled: {
    backgroundColor: colors.gray3,
  },
  obdConnectText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.white,
  },
});
