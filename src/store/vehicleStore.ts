import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  DEFAULT_VEHICLE_STATE,
  EVVariant,
  RegenLevel,
  VehicleState,
} from "../types/vehicle";

interface DriveMode {
  mode: "city" | "sport" | "eco";
  label: string;
}

interface VehicleStore extends VehicleState {
  // Extra UI state
  driveMode: DriveMode;
  isClimateOn: boolean;
  climateTemp: number;
  lastSyncedAt: string | null;

  // Actions
  setVariant: (variant: EVVariant) => void;
  setSoC: (soc: number) => void;
  setBatteryHealth: (health: number) => void;
  setBatteryTemperature: (temp: number) => void;
  setRegenLevel: (level: RegenLevel) => void;
  setDriveMode: (mode: DriveMode) => void;
  setClimateOn: (on: boolean) => void;
  setClimateTemp: (temp: number) => void;
  setConnected: (connected: boolean) => void;
  syncFromOBD: () => void;
  reset: () => void;
}

export const useVehicleStore = create<VehicleStore>()(
  persist(
    (set, get) => ({
      ...DEFAULT_VEHICLE_STATE,
      driveMode: { mode: "city", label: "City" },
      isClimateOn: true,
      climateTemp: 25,
      lastSyncedAt: null,

      setVariant: (variant) => set({ variant }),

      setSoC: (soc) => set({ currentSoC: Math.max(0, Math.min(100, soc)) }),

      setBatteryHealth: (health) =>
        set({ batteryHealth: Math.max(70, Math.min(100, health)) }),

      setBatteryTemperature: (temp) =>
        set({ batteryTemperature: Math.max(-20, Math.min(60, temp)) }),

      setRegenLevel: (level) => set({ regenLevel: level }),

      setDriveMode: (mode) => set({ driveMode: mode }),

      setClimateOn: (on) => set({ isClimateOn: on }),

      setClimateTemp: (temp) => set({ climateTemp: temp }),

      setConnected: (connected) =>
        set({
          isConnected: connected,
          lastSyncedAt: connected
            ? new Date().toISOString()
            : get().lastSyncedAt,
        }),

      syncFromOBD: () => {
        // Simulate fetching data from OBD
        const randomSoC = Math.floor(Math.random() * 40) + 50; // 50-90%
        const randomTemp = Math.floor(Math.random() * 15) + 20; // 20-35°C
        set({
          currentSoC: randomSoC,
          batteryTemperature: randomTemp,
          isConnected: true,
          lastSyncedAt: new Date().toISOString(),
        });
      },

      reset: () =>
        set({
          ...DEFAULT_VEHICLE_STATE,
          driveMode: { mode: "city", label: "City" },
          isClimateOn: true,
          climateTemp: 25,
          lastSyncedAt: null,
        }),
    }),
    {
      name: "rangeiq-vehicle-state",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
