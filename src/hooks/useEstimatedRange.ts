import { useMemo } from "react";
import {
  calculateRangePrediction,
  RangePrediction,
  RouteConditions,
  TripSettings,
} from "../services/rangeCalculator";
import { VehicleState } from "../types";

interface UseEstimatedRangeParams {
  vehicle: VehicleState;
  tripSettings?: Partial<TripSettings>;
  routeConditions?: Partial<RouteConditions>;
  distanceKm?: number;
}

interface EstimatedRangeResult {
  /** Simple estimated range based on current SoC and vehicle specs */
  estimatedRange: number;
  /** Full range prediction with all impacts (only if distanceKm provided) */
  prediction: RangePrediction | null;
}

/**
 * Custom hook for calculating estimated range with memoization
 * Prevents unnecessary recalculations when dependencies haven't changed
 */
export function useEstimatedRange({
  vehicle,
  tripSettings = {},
  routeConditions = {},
  distanceKm,
}: UseEstimatedRangeParams): EstimatedRangeResult {
  return useMemo(() => {
    // Simple estimated range calculation (without trip-specific factors)
    const realWorldRange =
      vehicle.variant.realWorldRange > 0 ? vehicle.variant.realWorldRange : 200;
    const batteryHealth =
      vehicle.batteryHealth > 0 ? vehicle.batteryHealth : 100;

    const estimatedRange = Math.round(
      (vehicle.currentSoC / 100) * realWorldRange * (batteryHealth / 100)
    );

    // Full prediction only if distance is provided
    let prediction: RangePrediction | null = null;
    if (distanceKm && distanceKm > 0) {
      prediction = calculateRangePrediction(
        vehicle,
        distanceKm,
        tripSettings,
        routeConditions
      );
    }

    return { estimatedRange, prediction };
  }, [vehicle, tripSettings, routeConditions, distanceKm]);
}

// Re-export the createTripSettingsFromVehicle from rangeCalculator for convenience
export { createTripSettingsFromVehicle } from "../services/rangeCalculator";
