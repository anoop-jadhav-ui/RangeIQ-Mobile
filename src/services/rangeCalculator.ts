/**
 * Comprehensive EV Range Calculator
 * Considers all factors that affect electric vehicle range
 */

import { VehicleState } from "../types/vehicle";

// ==================== TYPES ====================

export interface TripSettings {
  // Driving conditions
  drivingStyle: "eco" | "normal" | "sport"; // Affects consumption multiplier
  averageSpeed: number; // km/h - affects aero drag
  trafficCondition: "light" | "moderate" | "heavy"; // Stop-and-go uses more energy (can be auto-detected from Google Maps)

  // Climate control
  hvacMode: "off" | "cooling" | "heating";
  cabinPreconditioning: boolean; // Pre-heated/cooled while plugged in

  // Regenerative braking
  regenLevel: 0 | 1 | 2 | 3; // 0=off, 3=max regen

  // Load
  passengerCount: number; // Number of passengers
  cargoWeight: number; // Additional cargo in kg

  // Tire & rolling resistance
  tirePressure: "low" | "optimal" | "high";
  roadSurface: "dry" | "wet" | "rough";

  // Auxiliary loads (only significant ones that affect main battery)
  heatedSeats: boolean;

  // Battery condition
  batteryTemperature: number; // °C - cold batteries are less efficient
}

export interface RouteConditions {
  // Elevation
  elevationGain: number; // meters - total climb
  elevationLoss: number; // meters - total descent

  // Weather (from weather API)
  temperature: number; // °C
  windSpeed: number; // km/h
  windDirection: number; // degrees
  headwindAngle: number; // angle relative to travel direction
  precipitation: number; // mm
  humidity: number; // %
}

export interface RangeImpact {
  factor: string;
  impactPercent: number; // Positive = more consumption, Negative = less
  description: string;
}

export interface RangePrediction {
  baseConsumption: number; // Wh/km from vehicle specs
  adjustedConsumption: number; // Wh/km after all factors
  totalEnergyNeeded: number; // kWh for the trip
  estimatedEndSoC: number; // % battery at destination
  remainingRangeAtDestination: number; // km
  canComplete: boolean;
  safetyMargin: number; // km of buffer
  impacts: RangeImpact[];
  totalImpactPercent: number;
}

// ==================== CONSTANTS ====================

const DEFAULT_TRIP_SETTINGS: TripSettings = {
  drivingStyle: "normal", // city mode maps to normal
  averageSpeed: 60,
  trafficCondition: "moderate",
  hvacMode: "cooling", // cooling on by default
  cabinPreconditioning: false,
  regenLevel: 1, // Level 1 (Low)
  passengerCount: 2, // Default 2 passengers
  cargoWeight: 20, // Minimum 20kg cargo
  tirePressure: "optimal",
  roadSurface: "dry",
  heatedSeats: false,
  batteryTemperature: 25,
};

// Average weight per passenger (kg)
const AVG_PASSENGER_WEIGHT = 70;

// ==================== IMPACT CALCULATORS ====================

/**
 * Calculate driving style impact
 * Sport mode: +15-25% consumption
 * Eco mode: -10-15% consumption
 */
function calculateDrivingStyleImpact(
  style: TripSettings["drivingStyle"]
): RangeImpact {
  const impacts = {
    eco: { percent: -12, desc: "Eco driving saves energy" },
    normal: { percent: 0, desc: "Normal driving" },
    sport: { percent: 20, desc: "Sport mode increases consumption" },
  };
  const impact = impacts[style];
  return {
    factor: "Driving Style",
    impactPercent: impact.percent,
    description: impact.desc,
  };
}

/**
 * Calculate speed impact
 * Above 80 km/h, aero drag increases significantly
 * Formula: drag increases with square of speed
 */
function calculateSpeedImpact(speed: number): RangeImpact {
  let impactPercent = 0;
  let description = "Normal speed range";

  if (speed < 40) {
    impactPercent = 5; // City driving inefficiencies
    description = "Low speed city driving";
  } else if (speed > 120) {
    impactPercent = 35; // High speed aero penalty
    description = "High speed increases aero drag significantly";
  } else if (speed > 100) {
    impactPercent = 20;
    description = "Highway speed increases aero drag";
  } else if (speed > 80) {
    impactPercent = 10;
    description = "Moderate highway speed";
  }

  return {
    factor: "Speed",
    impactPercent,
    description,
  };
}

/**
 * Calculate traffic impact
 * Stop-and-go traffic increases consumption
 */
function calculateTrafficImpact(
  traffic: TripSettings["trafficCondition"]
): RangeImpact {
  const impacts = {
    light: { percent: -5, desc: "Light traffic, smooth driving" },
    moderate: { percent: 5, desc: "Moderate traffic" },
    heavy: { percent: 20, desc: "Heavy traffic, stop-and-go driving" },
  };
  const impact = impacts[traffic];
  return {
    factor: "Traffic",
    impactPercent: impact.percent,
    description: impact.desc,
  };
}

/**
 * Calculate HVAC impact
 * AC: 1-3 kW load
 * Heating (heat pump): 1-3 kW, resistive heating: 3-6 kW
 */
function calculateHVACImpact(
  mode: TripSettings["hvacMode"],
  outsideTemp: number,
  preConditioned: boolean
): RangeImpact {
  if (mode === "off") {
    return {
      factor: "Climate Control",
      impactPercent: 0,
      description: "HVAC off",
    };
  }

  let impactPercent = 0;
  let description = "";

  if (mode === "cooling") {
    // AC typically uses 1-3 kW, average impact ~8%
    const baseCoolingImpact = 8;
    // Hotter outside = more cooling needed
    const tempBonus = Math.max(0, (outsideTemp - 25) * 0.5);
    impactPercent = baseCoolingImpact + tempBonus;
    description = "Air conditioning on";
  } else if (mode === "heating") {
    // Heat pumps are more efficient, but still significant
    const baseHeatingImpact = 12;
    // Colder outside = more heating needed
    const tempBonus = Math.max(0, (20 - outsideTemp) * 0.8);
    impactPercent = baseHeatingImpact + tempBonus;
    description = "Cabin heating on";
  }

  // Preconditioning reduces impact by ~40%
  if (preConditioned) {
    impactPercent *= 0.6;
    description += " (pre-conditioned)";
  }

  return {
    factor: "Climate Control",
    impactPercent: Math.round(impactPercent),
    description,
  };
}

/**
 * Calculate regenerative braking benefit
 * Higher regen = more energy recovery on deceleration
 */
function calculateRegenImpact(
  level: TripSettings["regenLevel"],
  hasElevationLoss: boolean
): RangeImpact {
  const regenBenefits = {
    0: { percent: 0, desc: "Regen off - no energy recovery" },
    1: { percent: -3, desc: "Low regen - minimal recovery" },
    2: { percent: -8, desc: "Medium regen - good recovery" },
    3: { percent: -15, desc: "High regen - maximum recovery" },
  };

  const base = regenBenefits[level];
  let impactPercent = base.percent;
  let description = base.desc;

  // More benefit if route has elevation loss (downhill)
  if (hasElevationLoss && level > 0) {
    impactPercent -= 5;
    description += " (enhanced by downhill)";
  }

  return {
    factor: "Regenerative Braking",
    impactPercent,
    description,
  };
}

/**
 * Calculate weight/payload impact
 * Every 100kg adds ~1-2% consumption
 */
function calculateWeightImpact(
  passengerCount: number,
  cargoWeight: number
): RangeImpact {
  const totalPassengerWeight = passengerCount * AVG_PASSENGER_WEIGHT;
  const totalPayload = totalPassengerWeight + cargoWeight;

  // Impact: ~1.5% per 100kg additional weight
  const impactPercent = Math.round((totalPayload / 100) * 1.5);

  return {
    factor: "Payload",
    impactPercent,
    description: `${passengerCount} passengers + ${cargoWeight}kg cargo`,
  };
}

/**
 * Calculate tire pressure impact
 * Low pressure increases rolling resistance
 */
function calculateTirePressureImpact(
  pressure: TripSettings["tirePressure"]
): RangeImpact {
  const impacts = {
    low: { percent: 8, desc: "Low tire pressure increases rolling resistance" },
    optimal: { percent: 0, desc: "Optimal tire pressure" },
    high: {
      percent: -2,
      desc: "High pressure reduces rolling resistance slightly",
    },
  };
  const impact = impacts[pressure];
  return {
    factor: "Tire Pressure",
    impactPercent: impact.percent,
    description: impact.desc,
  };
}

/**
 * Calculate road surface impact
 */
function calculateRoadSurfaceImpact(
  surface: TripSettings["roadSurface"]
): RangeImpact {
  const impacts = {
    dry: { percent: 0, desc: "Dry road conditions" },
    wet: { percent: 8, desc: "Wet road increases rolling resistance" },
    rough: { percent: 12, desc: "Rough road surface" },
  };
  const impact = impacts[surface];
  return {
    factor: "Road Surface",
    impactPercent: impact.percent,
    description: impact.desc,
  };
}

/**
 * Calculate auxiliary loads impact
 * Note: Headlights use 12V battery but that's charged by main pack - impact is minimal
 * Heated seats do draw from main pack significantly
 */
function calculateAuxiliaryImpact(settings: TripSettings): RangeImpact {
  let totalImpact = 0;
  const activeLoads: string[] = [];

  if (settings.heatedSeats) {
    totalImpact += 2;
    activeLoads.push("heated seats");
  }

  // Infotainment has minimal impact, assume always on
  totalImpact += 1;

  return {
    factor: "Auxiliary Systems",
    impactPercent: Math.round(totalImpact),
    description:
      activeLoads.length > 0
        ? activeLoads.join(", ")
        : "Minimal auxiliary load",
  };
}

/**
 * Calculate battery temperature impact
 * Optimal: 20-30°C
 * Cold batteries have higher internal resistance
 */
function calculateBatteryTempImpact(temp: number): RangeImpact {
  let impactPercent = 0;
  let description = "Optimal battery temperature";

  if (temp < 0) {
    impactPercent = 30;
    description = "Very cold battery - significant capacity loss";
  } else if (temp < 10) {
    impactPercent = 20;
    description = "Cold battery - reduced efficiency";
  } else if (temp < 15) {
    impactPercent = 10;
    description = "Cool battery - slight efficiency loss";
  } else if (temp > 40) {
    impactPercent = 10;
    description = "Hot battery - thermal throttling possible";
  } else if (temp > 35) {
    impactPercent = 5;
    description = "Warm battery - slight efficiency loss";
  }

  return {
    factor: "Battery Temperature",
    impactPercent,
    description: `${temp}°C - ${description}`,
  };
}

/**
 * Calculate elevation impact
 * Climbing: ~10-15 Wh/km per 100m elevation gain
 * Descending: Can recover energy with regen
 */
function calculateElevationImpact(
  elevationGain: number,
  elevationLoss: number,
  distance: number,
  regenLevel: number
): RangeImpact {
  if (distance === 0) {
    return {
      factor: "Elevation",
      impactPercent: 0,
      description: "No elevation data",
    };
  }

  // Energy to climb: ~10-15 Wh per 100m elevation gain per ton of vehicle
  const climbEnergy = (elevationGain / 100) * 12; // Wh/km equivalent

  // Energy recovered from descent (depends on regen)
  const regenEfficiency = [0, 0.3, 0.5, 0.7][regenLevel];
  const descentRecovery = (elevationLoss / 100) * 12 * regenEfficiency;

  const netElevationEnergy = climbEnergy - descentRecovery;
  const impactPercent = Math.round((netElevationEnergy / distance) * 100);

  let description = "";
  if (elevationGain > elevationLoss) {
    description = `Net climb: ${elevationGain - elevationLoss}m`;
  } else if (elevationLoss > elevationGain) {
    description = `Net descent: ${elevationLoss - elevationGain}m`;
  } else {
    description = "Relatively flat route";
  }

  return {
    factor: "Elevation",
    impactPercent,
    description,
  };
}

/**
 * Calculate wind impact
 * Headwind increases consumption
 * Tailwind decreases consumption
 */
function calculateWindImpact(
  windSpeed: number,
  headwindAngle: number
): RangeImpact {
  if (windSpeed < 10) {
    return { factor: "Wind", impactPercent: 0, description: "Calm conditions" };
  }

  // Calculate effective headwind component
  const headwindComponent =
    windSpeed * Math.cos((headwindAngle * Math.PI) / 180);

  let impactPercent = 0;
  let description = "";

  if (headwindComponent > 20) {
    impactPercent = 15;
    description = "Strong headwind";
  } else if (headwindComponent > 10) {
    impactPercent = 8;
    description = "Moderate headwind";
  } else if (headwindComponent > 0) {
    impactPercent = 3;
    description = "Light headwind";
  } else if (headwindComponent < -20) {
    impactPercent = -10;
    description = "Strong tailwind";
  } else if (headwindComponent < -10) {
    impactPercent = -5;
    description = "Moderate tailwind";
  } else if (headwindComponent < 0) {
    impactPercent = -2;
    description = "Light tailwind";
  }

  return {
    factor: "Wind",
    impactPercent,
    description: `${description} (${Math.abs(
      Math.round(headwindComponent)
    )} km/h)`,
  };
}

/**
 * Calculate precipitation impact
 */
function calculatePrecipitationImpact(precipitation: number): RangeImpact {
  if (precipitation === 0) {
    return {
      factor: "Precipitation",
      impactPercent: 0,
      description: "Dry weather",
    };
  }

  let impactPercent = 0;
  let description = "";

  if (precipitation > 10) {
    impactPercent = 12;
    description = "Heavy rain - increased rolling resistance";
  } else if (precipitation > 5) {
    impactPercent = 8;
    description = "Moderate rain";
  } else {
    impactPercent = 4;
    description = "Light rain";
  }

  return {
    factor: "Precipitation",
    impactPercent,
    description,
  };
}

// ==================== MAIN CALCULATOR ====================

/**
 * Calculate comprehensive range prediction
 */
export function calculateRangePrediction(
  vehicle: VehicleState,
  distance: number, // km
  tripSettings: Partial<TripSettings> = {},
  routeConditions: Partial<RouteConditions> = {}
): RangePrediction {
  // Merge with defaults
  const settings: TripSettings = { ...DEFAULT_TRIP_SETTINGS, ...tripSettings };
  const conditions: RouteConditions = {
    elevationGain: 0,
    elevationLoss: 0,
    temperature: 25,
    windSpeed: 0,
    windDirection: 0,
    headwindAngle: 90, // Crosswind by default
    precipitation: 0,
    humidity: 50,
    ...routeConditions,
  };

  const impacts: RangeImpact[] = [];

  // Calculate all impacts
  impacts.push(calculateDrivingStyleImpact(settings.drivingStyle));
  impacts.push(calculateSpeedImpact(settings.averageSpeed));
  impacts.push(calculateTrafficImpact(settings.trafficCondition));
  impacts.push(
    calculateHVACImpact(
      settings.hvacMode,
      conditions.temperature,
      settings.cabinPreconditioning
    )
  );
  impacts.push(
    calculateRegenImpact(settings.regenLevel, conditions.elevationLoss > 0)
  );
  impacts.push(
    calculateWeightImpact(settings.passengerCount, settings.cargoWeight)
  );
  impacts.push(calculateTirePressureImpact(settings.tirePressure));
  impacts.push(calculateRoadSurfaceImpact(settings.roadSurface));
  impacts.push(calculateAuxiliaryImpact(settings));
  impacts.push(calculateBatteryTempImpact(settings.batteryTemperature));
  impacts.push(
    calculateElevationImpact(
      conditions.elevationGain,
      conditions.elevationLoss,
      distance,
      settings.regenLevel
    )
  );
  impacts.push(
    calculateWindImpact(conditions.windSpeed, conditions.headwindAngle)
  );
  impacts.push(calculatePrecipitationImpact(conditions.precipitation));

  // Filter out zero impacts for cleaner display in summary
  const significantImpacts = impacts.filter((i) => i.impactPercent !== 0);

  // Calculate total impact
  const totalImpactPercent = impacts.reduce(
    (sum, i) => sum + i.impactPercent,
    0
  );

  // Calculate consumption
  const baseConsumption = vehicle.variant.efficiency; // Wh/km
  const adjustedConsumption = baseConsumption * (1 + totalImpactPercent / 100);

  // Calculate energy needs
  const totalEnergyNeeded = (adjustedConsumption * distance) / 1000; // kWh

  // Calculate available energy
  const usableBatteryCapacity =
    vehicle.variant.batteryCapacity * (vehicle.batteryHealth / 100);
  const currentEnergy = usableBatteryCapacity * (vehicle.currentSoC / 100);

  // Calculate end state
  const remainingEnergy = currentEnergy - totalEnergyNeeded;
  const estimatedEndSoC = Math.max(
    0,
    (remainingEnergy / usableBatteryCapacity) * 100
  );

  // Calculate remaining range at destination
  const remainingRangeAtDestination = Math.max(
    0,
    (remainingEnergy * 1000) / adjustedConsumption
  );

  // Safety margin (10% battery = can complete)
  const safetyThreshold = 10; // 10% SoC
  const canComplete = estimatedEndSoC >= safetyThreshold;
  const safetyMargin = remainingRangeAtDestination - distance * 0.1; // Extra 10% buffer

  return {
    baseConsumption: Math.round(baseConsumption),
    adjustedConsumption: Math.round(adjustedConsumption),
    totalEnergyNeeded: Math.round(totalEnergyNeeded * 100) / 100,
    estimatedEndSoC: Math.round(estimatedEndSoC),
    remainingRangeAtDestination: Math.round(remainingRangeAtDestination),
    canComplete,
    safetyMargin: Math.round(safetyMargin),
    impacts: impacts, // Return all impacts for full breakdown view
    totalImpactPercent: Math.round(totalImpactPercent),
  };
}

/**
 * Get default trip settings
 */
export function getDefaultTripSettings(): TripSettings {
  return { ...DEFAULT_TRIP_SETTINGS };
}

/**
 * Extended vehicle state interface for creating trip settings
 */
interface ExtendedVehicleState extends VehicleState {
  driveMode?: { mode: "city" | "sport" | "eco"; label: string };
  isClimateOn?: boolean;
  climateTemp?: number;
}

/**
 * Create trip settings from vehicle store settings
 * Maps user's vehicle settings to trip settings
 */
export function createTripSettingsFromVehicle(
  vehicle: ExtendedVehicleState
): TripSettings {
  const defaults = getDefaultTripSettings();

  // Map drive mode to driving style
  let drivingStyle: TripSettings["drivingStyle"] = "normal";
  if (vehicle.driveMode?.mode === "eco") {
    drivingStyle = "eco";
  } else if (vehicle.driveMode?.mode === "sport") {
    drivingStyle = "sport";
  }

  // Map HVAC settings - use isClimateOn as source of truth
  let hvacMode: TripSettings["hvacMode"] = "off";
  if (vehicle.isClimateOn === true) {
    // Climate is on - use the hvacMode, default to cooling if not set
    hvacMode = vehicle.hvacMode === "off" ? "cooling" : vehicle.hvacMode;
  }

  // Map tire pressure (default is usually around 32-35 PSI)
  let tirePressure: TripSettings["tirePressure"] = "optimal";
  if (vehicle.tirePressure < 30) {
    tirePressure = "low";
  } else if (vehicle.tirePressure > 36) {
    tirePressure = "high";
  }

  return {
    ...defaults,
    drivingStyle,
    hvacMode,
    regenLevel: (vehicle.regenLevel?.level ?? 1) as TripSettings["regenLevel"],
    batteryTemperature: vehicle.batteryTemperature ?? 25,
    tirePressure,
  };
}
