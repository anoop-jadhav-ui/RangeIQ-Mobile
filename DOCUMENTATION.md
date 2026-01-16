# RangeIQ Mobile - Documentation

> **Last Updated:** January 16, 2026  
> **Version:** 1.0.0  
> **Platform:** iOS & Android (Expo/React Native)

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Features](#features)
5. [State Management](#state-management)
6. [API Integrations](#api-integrations)
7. [Services](#services)
8. [Screens](#screens)
9. [Components](#components)
10. [Configuration](#configuration)
11. [Development Setup](#development-setup)
12. [Future Enhancements](#future-enhancements)

---

## Overview

**RangeIQ** is an intelligent EV (Electric Vehicle) range prediction mobile application designed to help EV owners accurately estimate their vehicle's range based on real-world conditions. Unlike manufacturer estimates, RangeIQ considers multiple factors that affect actual driving range.

### Key Value Propositions

- **Accurate Range Prediction**: Considers 13+ factors including weather, elevation, driving style, and vehicle settings
- **Real-time Route Planning**: Integrates with Google Maps for accurate route distance and duration
- **Personalized Settings**: Accounts for individual vehicle configurations (regen level, HVAC, tire pressure, etc.)
- **OBD Integration Ready**: Architecture supports real-time vehicle data via OBD-II connection
- **Saved Locations**: Persistent storage for frequently visited destinations

---

## Tech Stack

| Technology        | Purpose                         |
| ----------------- | ------------------------------- |
| **Expo SDK 52**   | Cross-platform mobile framework |
| **React Native**  | UI framework                    |
| **TypeScript**    | Type-safe JavaScript            |
| **Expo Router**   | File-based navigation           |
| **Zustand**       | Lightweight state management    |
| **AsyncStorage**  | Persistent local storage        |
| **expo-location** | GPS and location services       |

### Key Dependencies

```json
{
  "expo": "~52.0.0",
  "expo-router": "~4.0.0",
  "zustand": "^4.x",
  "@react-native-async-storage/async-storage": "^1.x",
  "expo-location": "~18.x",
  "@slider/react-native-slider": "^4.x"
}
```

---

## Project Structure

```
RangeIQ-mobile/
├── app/                          # Expo Router pages
│   ├── _layout.tsx               # Root layout with providers
│   ├── modal.tsx                 # Modal screen
│   └── (tabs)/                   # Tab-based navigation
│       ├── _layout.tsx           # Tab bar configuration
│       ├── index.tsx             # Dashboard screen
│       ├── route.tsx             # Route planning screen
│       └── settings.tsx          # Settings screen
├── src/
│   ├── components/               # Reusable UI components
│   │   ├── Card.tsx
│   │   ├── List.tsx
│   │   ├── RangeRing.tsx         # Circular range indicator
│   │   └── index.ts
│   ├── services/                 # Business logic & API calls
│   │   ├── api/
│   │   │   ├── googleMaps.ts     # Google Maps API integration
│   │   │   ├── weather.ts        # Open-Meteo weather API
│   │   │   └── index.ts
│   │   ├── rangeCalculator.ts    # Comprehensive range prediction
│   │   └── index.ts
│   ├── store/                    # Zustand state stores
│   │   ├── vehicleStore.ts       # Vehicle state & settings
│   │   ├── locationStore.ts      # Saved locations & recent searches
│   │   └── index.ts
│   ├── theme/                    # Design tokens
│   │   └── index.ts
│   └── types/                    # TypeScript interfaces
│       ├── vehicle.ts
│       └── index.ts
├── assets/                       # Images, fonts, etc.
├── .env                          # Environment variables
├── app.json                      # Expo configuration
├── package.json
└── tsconfig.json
```

---

## Features

### 1. Dashboard (`app/(tabs)/index.tsx`)

The main home screen displaying vehicle status at a glance.

**Features:**

- **Range Ring Visualization**: Circular gauge showing current vs. max range
- **Battery Health Display**: Shows current battery health percentage
- **Battery Temperature**: Real-time temperature monitoring
- **Efficiency Stats**: Wh/km efficiency display
- **OBD Connection**: Simulated OBD-II connection for real data sync
- **Weather Conditions**: Current weather display (placeholder)
- **Quick Actions Grid**: Navigation shortcuts to other features
- **Vehicle Info Card**: Model, battery capacity, range specs

**Key States:**

- `vehicle.currentSoC` - Current State of Charge
- `vehicle.batteryHealth` - Battery health percentage
- `vehicle.batteryTemperature` - Battery temperature in Celsius
- `vehicle.isConnected` - OBD connection status

---

### 2. Route Planning (`app/(tabs)/route.tsx`)

Comprehensive route planning with intelligent range prediction.

**Features:**

#### Location Selection

- **Origin Selection**:
  - Use current GPS location (via `expo-location`)
  - Search via Google Places Autocomplete
  - Select from saved locations
  - Select from recent searches
- **Destination Selection**:
  - Search via Google Places Autocomplete
  - Select from saved locations
  - Quick Destinations section

#### GPS Current Location

- Requests location permission
- Gets device GPS coordinates
- Reverse geocodes to human-readable address
- Shows permission denied state gracefully

#### Saved Locations System

- Persist locations to device storage
- Custom naming (e.g., "Home", "Work")
- Icon selection (home, briefcase, star, heart, car, cafe, restaurant, cart, fitness, location)
- Delete saved locations
- Stored via Zustand + AsyncStorage

#### Recent Searches

- Automatically tracks searched locations
- Shows last 5 searches
- Can save recent to saved locations
- Clear all recent searches option

#### Route Calculation

- Distance calculation via Google Directions API
- Duration estimation
- Fallback calculation using Haversine formula when API unavailable

#### Trip Settings Modal

Comprehensive settings that affect range prediction:

| Setting         | Options/Range            | Description                 |
| --------------- | ------------------------ | --------------------------- |
| Driving Style   | Eco / Normal / Sport     | Affects energy consumption  |
| Target Speed    | 60-140 km/h              | Highway speed target        |
| HVAC Mode       | Off / Heat / Cool / Auto | Climate control setting     |
| HVAC Intensity  | Low / Medium / High      | Climate power level         |
| Preconditioning | On/Off                   | Battery pre-heating/cooling |
| Regen Level     | Low / Standard / High    | Regenerative braking        |
| Passengers      | 0-7                      | Additional weight           |
| Cargo Weight    | 0-200 kg                 | Luggage/cargo weight        |
| Tire Pressure   | Low / Normal / High      | Rolling resistance factor   |
| Road Surface    | Highway / City / Mixed   | Road condition              |
| Headlights      | On/Off                   | Auxiliary power draw        |
| Heated Seats    | On/Off                   | Auxiliary power draw        |
| Heated Steering | On/Off                   | Auxiliary power draw        |

> **Note**: Battery Temperature is automatically pulled from the vehicle store (OBD or last synced value) and is displayed as read-only in Trip Settings. This ensures accurate range prediction without requiring user estimation.

#### Range Prediction Display

- **Predicted Range**: Estimated remaining km after trip
- **Energy Required**: kWh needed for the trip
- **Arrival SoC**: Battery percentage at destination
- **Weather Impact**: Real-time weather effect on range
- **Impact Breakdown**: Shows top 3 range factors
- **Full Impact Analysis**: All 13+ factors with percentages

---

### 3. Settings (`app/(tabs)/settings.tsx`)

Vehicle configuration and app preferences.

**Features:**

- Vehicle variant selection (XUV 400 variants)
- Current State of Charge adjustment
- Battery health configuration
- Regen level selection
- Odometer reading
- Reset to defaults

---

## State Management

### Vehicle Store (`src/store/vehicleStore.ts`)

Manages all vehicle-related state with persistence.

```typescript
interface VehicleState {
  variant: VehicleVariant;
  currentSoC: number; // 0-100%
  batteryHealth: number; // 0-100%
  batteryTemperature: number; // Celsius
  odometer: number; // km
  regenLevel: RegenLevel;
  isConnected: boolean; // OBD connection
  lastSyncedAt: string | null;
}
```

**Actions:**

- `setVariant(variant)` - Change vehicle model
- `setSoC(value)` - Update state of charge
- `setBatteryHealth(value)` - Update battery health
- `setRegenLevel(level)` - Change regen setting
- `setConnected(status)` - Toggle OBD connection
- `syncFromOBD()` - Simulate OBD data sync
- `resetToDefaults()` - Reset all settings

---

### Location Store (`src/store/locationStore.ts`)

Manages saved locations and search history.

```typescript
interface SavedLocation {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  icon?:
    | "home"
    | "briefcase"
    | "star"
    | "heart"
    | "location"
    | "car"
    | "cafe"
    | "restaurant"
    | "cart"
    | "fitness";
  createdAt: string;
}

interface LocationStore {
  savedLocations: SavedLocation[];
  recentSearches: SavedLocation[];
}
```

**Actions:**

- `addLocation(location)` - Save a new location
- `updateLocation(id, updates)` - Modify existing location
- `removeLocation(id)` - Delete a saved location
- `addRecentSearch(location)` - Add to search history
- `clearRecentSearches()` - Clear all history
- `getLocationById(id)` - Retrieve specific location

---

## API Integrations

### Google Maps APIs (`src/services/api/googleMaps.ts`)

**Required APIs (Google Cloud Console):**

1. **Places API** - Location autocomplete
2. **Directions API** - Route calculation
3. **Geocoding API** - Address to coordinates

**Configuration:**

```env
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
```

**Functions:**

| Function                             | Purpose                           |
| ------------------------------------ | --------------------------------- |
| `searchPlaces(query)`                | Autocomplete location search      |
| `getPlaceDetails(placeId)`           | Get coordinates for a place       |
| `getDirections(origin, destination)` | Calculate route distance/duration |
| `reverseGeocode(lat, lng)`           | Convert coordinates to address    |

**Error Handling:**

- `REQUEST_DENIED` - API not enabled or invalid key
- `OVER_QUERY_LIMIT` - Rate limiting
- `INVALID_REQUEST` - Malformed request
- `ZERO_RESULTS` - No results found
- `NOT_FOUND` - Place not found

---

### Weather API (`src/services/api/weather.ts`)

Uses **Open-Meteo** (free, no API key required).

**Functions:**

| Function                          | Purpose                        |
| --------------------------------- | ------------------------------ |
| `getCurrentWeather(lat, lng)`     | Get current weather conditions |
| `calculateWeatherImpact(weather)` | Calculate range impact %       |
| `getWeatherIcon(code)`            | Get Ionicons name for weather  |

**Weather Data:**

```typescript
interface WeatherData {
  temperature: number; // Celsius
  humidity: number; // Percentage
  windSpeed: number; // km/h
  weatherCode: number; // WMO code
  precipitation: number; // mm
}
```

---

## Services

### Range Calculator (`src/services/rangeCalculator.ts`)

Comprehensive EV range prediction considering 13+ real-world factors.

**Function:**

```typescript
calculateRangePrediction(
  vehicle: VehicleState,
  tripSettings: TripSettings,
  routeConditions: RouteConditions
): RangePrediction
```

**Impact Factors:**

| Factor              | Typical Impact | Description                     |
| ------------------- | -------------- | ------------------------------- |
| Driving Style       | -10% to +10%   | Eco saves, Sport costs          |
| Speed               | -15% to +5%    | Higher speed = more drag        |
| Traffic             | -5% to 0%      | Stop-and-go efficiency          |
| HVAC                | -15% to +3%    | Heating costs more than cooling |
| Preconditioning     | -3% to +2%     | Battery thermal management      |
| Regen Level         | -3% to +5%     | Energy recovery                 |
| Weight (Passengers) | -3.5%          | ~0.5% per passenger             |
| Cargo Weight        | -4%            | ~0.02% per kg                   |
| Tire Pressure       | -8% to +2%     | Rolling resistance              |
| Road Surface        | -5% to +2%     | Highway vs city                 |
| Headlights          | -1.5%          | Auxiliary power                 |
| Heated Seats        | -1.5%          | Auxiliary power                 |
| Heated Steering     | -0.5%          | Auxiliary power                 |
| Battery Temperature | -20% to -2%    | Extreme temps hurt range        |
| Elevation Gain      | -10%           | Climbing hills                  |
| Elevation Loss      | +5%            | Descending + regen              |
| Wind                | -10% to +3%    | Headwind vs tailwind            |
| Precipitation       | -3%            | Rain/snow resistance            |

**Output:**

```typescript
interface RangePrediction {
  baseRange: number; // km without factors
  predictedRange: number; // km with all factors
  rangeAfterTrip: number; // km remaining at destination
  energyRequired: number; // kWh for trip
  arrivalSoC: number; // % at destination
  totalImpactPercent: number; // Net impact
  impacts: RangeImpact[]; // Detailed breakdown
  weatherImpact?: number; // Weather-specific impact
}
```

---

## Screens

### Tab Navigation

| Tab      | Icon       | Screen                            |
| -------- | ---------- | --------------------------------- |
| Home     | `home`     | Dashboard with vehicle status     |
| Route    | `navigate` | Route planning & range prediction |
| Settings | `settings` | Vehicle & app configuration       |

---

## Components

### RangeRing (`src/components/RangeRing.tsx`)

Circular progress indicator showing remaining range.

**Props:**

```typescript
interface RangeRingProps {
  currentRange: number; // Current estimated range
  maxRange: number; // Maximum possible range
  currentSoC: number; // Battery percentage
  size?: number; // Ring diameter (default: 200)
  strokeWidth?: number; // Ring thickness (default: 12)
}
```

---

## Configuration

### Environment Variables

Create `.env` file in project root:

```env
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

### Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create or select a project
3. Enable these APIs:
   - Places API
   - Directions API
   - Geocoding API
4. Create API key with restrictions:
   - Application restriction: None (or Android/iOS apps)
   - API restriction: Restrict to above APIs
5. Add key to `.env` file

---

## Development Setup

### Prerequisites

- Node.js 18+
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on device (for testing)

### Installation

```bash
# Clone repository
git clone <repo-url>
cd RangeIQ-mobile

# Install dependencies
npm install

# Create environment file
cp .env.example .env
# Add your Google Maps API key

# Start development server
npm start
```

### Running on Device

1. Start Expo: `npm start`
2. Scan QR code with Expo Go app
3. Or press `i` for iOS simulator / `a` for Android emulator

---

## Session Improvements Log

### Session 1 (January 16, 2026)

1. **Google Maps Integration**

   - Added Places Autocomplete for location search
   - Integrated Directions API for route calculation
   - Implemented Geocoding for address resolution
   - Added comprehensive error handling for API failures

2. **Origin Location Selection**

   - Converted origin from static to selectable
   - Added "From" field tap handler
   - Enabled both origin and destination modification

3. **Comprehensive Range Calculator**

   - Created `rangeCalculator.ts` service
   - Implemented 13+ impact factors
   - Added Trip Settings modal with all controls
   - Added impact breakdown visualization

4. **GPS Current Location**

   - Installed `expo-location` package
   - Added permission handling
   - Implemented current location detection
   - Added reverse geocoding for address

5. **Saved Locations System**

   - Created `locationStore.ts` with Zustand
   - Added persistence via AsyncStorage
   - Implemented save/delete functionality
   - Added icon customization
   - Created save location modal

6. **Recent Searches**

   - Auto-tracking of searched locations
   - Display in search modal
   - Save to favorites option
   - Clear history functionality

7. **UI/UX Improvements**
   - Redesigned search modal
   - Added empty states with guidance
   - Quick Destinations section
   - Section headers with actions

---

## Future Enhancements

### Planned Features

1. **Real OBD-II Integration**

   - Bluetooth connection to OBD adapter
   - Real-time SoC and battery data
   - Live efficiency monitoring

2. **Charging Station Finder**

   - Nearby charger locations
   - Availability status
   - Price comparison
   - Route planning with charging stops

3. **Trip History**

   - Past trip records
   - Actual vs predicted range comparison
   - Efficiency trends over time

4. **Widget Support**

   - Home screen widget for range
   - Lock screen complications

5. **Multi-Vehicle Support**

   - Save multiple vehicles
   - Quick vehicle switching

6. **Social Features**

   - Share routes with other EV owners
   - Community-reported road conditions

7. **Advanced Analytics**

   - Driving pattern analysis
   - Seasonal efficiency trends
   - Battery degradation tracking

8. **Map Integration**
   - In-app map view
   - Turn-by-turn navigation
   - Live traffic overlay

---

## Troubleshooting

### Common Issues

| Issue                      | Solution                                |
| -------------------------- | --------------------------------------- |
| API REQUEST_DENIED         | Enable APIs in Google Cloud Console     |
| Location permission denied | Check device settings, request again    |
| Blank search results       | Verify API key is correct and has quota |
| Store not persisting       | Check AsyncStorage permissions          |
| Expo not loading           | Clear cache: `expo start -c`            |

### Debug Mode

Enable verbose logging:

```typescript
// In any service file
console.log("[RangeIQ Debug]", data);
```

---

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

---

## License

This project is proprietary software. All rights reserved.

---

_Documentation generated for RangeIQ Mobile v1.0.0_
