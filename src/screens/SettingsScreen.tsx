import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ListGroup, ListItem, ListPicker, ListToggle } from "../components";
import { useVehicleStore } from "../store";
import { EV_VARIANTS, getVariantsByManufacturer, EVVariant } from "../types/vehicle";
import { colors, spacing } from "../theme";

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

export function SettingsScreen() {
  const vehicle = useVehicleStore();
  const [manufacturer, setManufacturer] = useState<keyof typeof EV_VARIANTS>("Tata");

  const modelOptions = getVariantsByManufacturer(manufacturer).map((v) => ({
    key: v.id,
    label: v.name,
  }));

  const handleManufacturerChange = (key: string) => {
    const newMfr = key as keyof typeof EV_VARIANTS;
    setManufacturer(newMfr);
    // Auto-select first variant of new manufacturer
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <Text style={styles.screenTitle}>Settings</Text>

        {/* Vehicle Section */}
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

        {/* Vehicle Info */}
        <ListGroup header="Vehicle Specs">
          <ListItem
            label="Battery Capacity"
            value={`${vehicle.variant.batteryCapacity} kWh`}
            icon={<Ionicons name="battery-full" size={22} color={colors.green} />}
          />
          <ListItem
            label="Real World Range"
            value={`${vehicle.variant.realWorldRange} km`}
            icon={<Ionicons name="speedometer" size={22} color={colors.orange} />}
          />
          <ListItem
            label="Efficiency"
            value={`${vehicle.variant.efficiency} Wh/km`}
            icon={<Ionicons name="flash" size={22} color={colors.yellow} />}
          />
        </ListGroup>

        {/* Battery Section */}
        <ListGroup header="Battery Status">
          <ListItem
            label="Current SoC"
            value={`${vehicle.currentSoC}%`}
            icon={<Ionicons name="battery-charging" size={22} color={colors.blue} />}
          />
          <ListItem
            label="Battery Health"
            value={`${vehicle.batteryHealth}%`}
            icon={<Ionicons name="medkit" size={22} color={colors.pink} />}
          />
          <ListItem
            label="Battery Temperature"
            value={`${vehicle.batteryTemperature}°C`}
            icon={<Ionicons name="thermometer" size={22} color={colors.orange} />}
          />
        </ListGroup>

        {/* Driving Settings */}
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
            icon={<Ionicons name="speedometer-outline" size={22} color={colors.purple} />}
          />
        </ListGroup>

        {/* Climate Control */}
        <ListGroup header="Climate Control">
          <ListToggle
            label="Climate On"
            value={vehicle.isClimateOn}
            onValueChange={vehicle.setClimateOn}
            icon={<Ionicons name="snow" size={22} color={colors.teal} />}
          />
          <ListItem
            label="Target Temperature"
            value={`${vehicle.climateTemp}°C`}
            icon={<Ionicons name="thermometer" size={22} color={colors.orange} />}
          />
        </ListGroup>

        {/* OBD Connection */}
        <ListGroup header="OBD Connection" footer="Connect to an OBD-II device for real-time vehicle data.">
          <ListItem
            label="Status"
            value={vehicle.isConnected ? "Connected" : "Disconnected"}
            icon={
              <Ionicons
                name={vehicle.isConnected ? "bluetooth" : "bluetooth-outline"}
                size={22}
                color={vehicle.isConnected ? colors.green : colors.gray1}
              />
            }
          />
          <ListItem
            label="Scan for Devices"
            showChevron
            onPress={() => Alert.alert("Bluetooth", "Bluetooth scanning not implemented yet.")}
            icon={<Ionicons name="scan" size={22} color={colors.blue} />}
          />
        </ListGroup>

        {/* About */}
        <ListGroup header="About">
          <ListItem
            label="Version"
            value="1.0.0"
            icon={<Ionicons name="information-circle" size={22} color={colors.gray1} />}
          />
          <ListItem
            label="Help & Feedback"
            showChevron
            onPress={() => {}}
            icon={<Ionicons name="help-circle" size={22} color={colors.blue} />}
          />
        </ListGroup>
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
    paddingBottom: 100,
  },
  screenTitle: {
    fontSize: 32,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: spacing.xl,
  },
});
