// EV Vehicle Specifications
export interface EVVariant {
  id: string;
  name: string;
  fullName: string;
  manufacturer: string;
  batteryCapacity: number;
  officialRange: number;
  realWorldRange: number;
  motorPower: number;
  motorPowerKW: number;
  torque: number;
  topSpeed: number;
  acceleration0to100: number;
  groundClearance: number;
  fastChargePower: number;
  acChargePower: number;
  efficiency: number; // Wh/km
}

export interface Manufacturer {
  id: string;
  name: string;
  logo?: string;
  country: string;
}

export interface RegenLevel {
  level: number;
  label: string;
}

export interface VehicleState {
  variant: EVVariant;
  currentSoC: number;
  batteryHealth: number;
  batteryTemperature: number;
  regenLevel: RegenLevel;
  hvacOn: boolean;
  hvacMode: "off" | "cooling" | "heating";
  hvacTemperature: number;
  tirePressure: number;
  payload: number;
  odometer: number;
  isConnected: boolean;
}

export const MANUFACTURERS: Record<string, Manufacturer> = {
  Tata: { id: "tata", name: "Tata Motors", country: "India" },
  Mahindra: { id: "mahindra", name: "Mahindra", country: "India" },
  MG: { id: "mg", name: "MG Motor", country: "UK/China" },
  Hyundai: { id: "hyundai", name: "Hyundai", country: "South Korea" },
  Kia: { id: "kia", name: "Kia", country: "South Korea" },
  BYD: { id: "byd", name: "BYD", country: "China" },
};

export const EV_VARIANTS = {
  Tata: [
    {
      id: "nexon-ev-mr",
      name: "Nexon EV MR",
      fullName: "Tata Nexon EV Medium Range",
      manufacturer: "Tata",
      batteryCapacity: 30,
      officialRange: 275,
      realWorldRange: 210,
      motorPower: 129,
      motorPowerKW: 95,
      torque: 215,
      topSpeed: 120,
      acceleration0to100: 9.4,
      groundClearance: 205,
      fastChargePower: 50,
      acChargePower: 3.3,
      efficiency: 130,
    },
    {
      id: "nexon-ev-lr",
      name: "Nexon EV LR",
      fullName: "Tata Nexon EV Long Range",
      manufacturer: "Tata",
      batteryCapacity: 45,
      officialRange: 489,
      realWorldRange: 320,
      motorPower: 144,
      motorPowerKW: 105,
      torque: 215,
      topSpeed: 150,
      acceleration0to100: 8.75,
      groundClearance: 190,
      fastChargePower: 60,
      acChargePower: 7.2,
      efficiency: 140,
    },
    {
      id: "tiago-ev-lr",
      name: "Tiago EV LR",
      fullName: "Tata Tiago EV Long Range",
      manufacturer: "Tata",
      batteryCapacity: 24,
      officialRange: 315,
      realWorldRange: 230,
      motorPower: 74,
      motorPowerKW: 55,
      torque: 114,
      topSpeed: 120,
      acceleration0to100: 11.2,
      groundClearance: 165,
      fastChargePower: 50,
      acChargePower: 7.2,
      efficiency: 105,
    },
    {
      id: "punch-ev-lr",
      name: "Punch EV LR",
      fullName: "Tata Punch EV Long Range",
      manufacturer: "Tata",
      batteryCapacity: 35,
      officialRange: 421,
      realWorldRange: 310,
      motorPower: 122,
      motorPowerKW: 90,
      torque: 190,
      topSpeed: 140,
      acceleration0to100: 9.5,
      groundClearance: 190,
      fastChargePower: 70,
      acChargePower: 7.2,
      efficiency: 120,
    },
    {
      id: "curvv-ev",
      name: "Curvv EV",
      fullName: "Tata Curvv EV",
      manufacturer: "Tata",
      batteryCapacity: 55,
      officialRange: 585,
      realWorldRange: 420,
      motorPower: 167,
      motorPowerKW: 123,
      torque: 215,
      topSpeed: 160,
      acceleration0to100: 8.6,
      groundClearance: 190,
      fastChargePower: 70,
      acChargePower: 11,
      efficiency: 135,
    },
  ],
  Mahindra: [
    {
      id: "xuv400-el",
      name: "XUV400 EL",
      fullName: "Mahindra XUV400 EL",
      manufacturer: "Mahindra",
      batteryCapacity: 39.4,
      officialRange: 456,
      realWorldRange: 330,
      motorPower: 150,
      motorPowerKW: 110,
      torque: 310,
      topSpeed: 150,
      acceleration0to100: 8.3,
      groundClearance: 180,
      fastChargePower: 50,
      acChargePower: 11,
      efficiency: 125,
    },
    {
      id: "be6e",
      name: "BE 6e",
      fullName: "Mahindra BE 6e",
      manufacturer: "Mahindra",
      batteryCapacity: 59,
      officialRange: 535,
      realWorldRange: 400,
      motorPower: 228,
      motorPowerKW: 170,
      torque: 380,
      topSpeed: 175,
      acceleration0to100: 6.7,
      groundClearance: 207,
      fastChargePower: 175,
      acChargePower: 11,
      efficiency: 150,
    },
  ],
  MG: [
    {
      id: "zs-ev",
      name: "ZS EV",
      fullName: "MG ZS EV",
      manufacturer: "MG",
      batteryCapacity: 50.3,
      officialRange: 461,
      realWorldRange: 340,
      motorPower: 176,
      motorPowerKW: 130,
      torque: 280,
      topSpeed: 175,
      acceleration0to100: 8.2,
      groundClearance: 175,
      fastChargePower: 76,
      acChargePower: 7.4,
      efficiency: 145,
    },
    {
      id: "comet-ev",
      name: "Comet EV",
      fullName: "MG Comet EV",
      manufacturer: "MG",
      batteryCapacity: 17.3,
      officialRange: 230,
      realWorldRange: 160,
      motorPower: 42,
      motorPowerKW: 31,
      torque: 110,
      topSpeed: 100,
      acceleration0to100: 15,
      groundClearance: 165,
      fastChargePower: 30,
      acChargePower: 3.3,
      efficiency: 100,
    },
  ],
  Hyundai: [
    {
      id: "kona-ev",
      name: "Kona Electric",
      fullName: "Hyundai Kona Electric",
      manufacturer: "Hyundai",
      batteryCapacity: 65.4,
      officialRange: 484,
      realWorldRange: 380,
      motorPower: 218,
      motorPowerKW: 160,
      torque: 255,
      topSpeed: 167,
      acceleration0to100: 7.6,
      groundClearance: 170,
      fastChargePower: 100,
      acChargePower: 11,
      efficiency: 150,
    },
    {
      id: "ioniq5",
      name: "Ioniq 5",
      fullName: "Hyundai Ioniq 5",
      manufacturer: "Hyundai",
      batteryCapacity: 72.6,
      officialRange: 631,
      realWorldRange: 450,
      motorPower: 325,
      motorPowerKW: 239,
      torque: 605,
      topSpeed: 185,
      acceleration0to100: 5.1,
      groundClearance: 160,
      fastChargePower: 233,
      acChargePower: 11,
      efficiency: 170,
    },
  ],
  Kia: [
    {
      id: "ev6",
      name: "EV6",
      fullName: "Kia EV6",
      manufacturer: "Kia",
      batteryCapacity: 77.4,
      officialRange: 708,
      realWorldRange: 480,
      motorPower: 325,
      motorPowerKW: 239,
      torque: 605,
      topSpeed: 188,
      acceleration0to100: 5.2,
      groundClearance: 160,
      fastChargePower: 233,
      acChargePower: 11,
      efficiency: 165,
    },
  ],
  BYD: [
    {
      id: "atto3",
      name: "Atto 3",
      fullName: "BYD Atto 3",
      manufacturer: "BYD",
      batteryCapacity: 60.5,
      officialRange: 521,
      realWorldRange: 380,
      motorPower: 204,
      motorPowerKW: 150,
      torque: 310,
      topSpeed: 160,
      acceleration0to100: 7.3,
      groundClearance: 175,
      fastChargePower: 80,
      acChargePower: 7,
      efficiency: 155,
    },
    {
      id: "seal",
      name: "Seal",
      fullName: "BYD Seal",
      manufacturer: "BYD",
      batteryCapacity: 82.5,
      officialRange: 650,
      realWorldRange: 480,
      motorPower: 530,
      motorPowerKW: 390,
      torque: 670,
      topSpeed: 180,
      acceleration0to100: 3.8,
      groundClearance: 150,
      fastChargePower: 150,
      acChargePower: 11,
      efficiency: 170,
    },
  ],
};

export const REGEN_LEVELS: RegenLevel[] = [
  { level: 0, label: "Off" },
  { level: 1, label: "Low" },
  { level: 2, label: "Medium" },
  { level: 3, label: "High" },
];

export const DEFAULT_VEHICLE_STATE: VehicleState = {
  variant: EV_VARIANTS.Tata[1], // Nexon EV LR
  currentSoC: 80,
  batteryHealth: 100,
  batteryTemperature: 25,
  regenLevel: REGEN_LEVELS[1], // Level 1 (Low)
  hvacOn: true,
  hvacMode: "cooling",
  hvacTemperature: 25,
  tirePressure: 33,
  payload: 75,
  odometer: 0,
  isConnected: false,
};

export function getVariantsByManufacturer(manufacturer: string): EVVariant[] {
  return EV_VARIANTS[manufacturer as keyof typeof EV_VARIANTS] || [];
}

export function getAvailableEnergy(state: VehicleState): number {
  return (
    (state.variant.batteryCapacity * state.currentSoC * state.batteryHealth) /
    10000
  );
}

export function getSimpleRangeEstimate(state: {
  variant: EVVariant;
  currentSoC: number;
  batteryHealth: number;
}): number {
  const availableEnergy =
    (state.variant.batteryCapacity * state.currentSoC * state.batteryHealth) /
    10000;
  const consumptionPerKm = state.variant.efficiency / 1000;
  return Math.round(availableEnergy / consumptionPerKm);
}
