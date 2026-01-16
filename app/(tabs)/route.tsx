import { RouteLoadingSkeleton, SearchResultsSkeleton } from "@/src/components";
import {
  getCurrentWeather,
  getDirections,
  getPlaceDetails,
  getWeatherIcon,
  isGoogleMapsConfigured,
  PlacePrediction,
  searchPlaces,
  WeatherData,
} from "@/src/services/api";
import {
  calculateRangePrediction,
  createTripSettingsFromVehicle,
  RangePrediction,
  RouteConditions,
  TripSettings,
} from "@/src/services/rangeCalculator";
import { SavedLocation, useLocationStore, useVehicleStore } from "@/src/store";
import { borderRadius, colors, spacing } from "@/src/theme";
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import * as Location from "expo-location";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Icon options for saved locations
const LOCATION_ICONS = [
  "home",
  "briefcase",
  "star",
  "heart",
  "location",
  "car",
  "cafe",
  "restaurant",
  "cart",
  "fitness",
] as const;

interface SelectedLocation {
  name: string;
  address: string;
  lat: number;
  lng: number;
}

interface RouteResult {
  distance: number;
  duration: number;
  durationInTraffic: number | null;
  trafficCondition: "light" | "moderate" | "heavy";
  elevationGain?: number;
  elevationLoss?: number;
  destination: SelectedLocation;
}

export default function RouteScreen() {
  const insets = useSafeAreaInsets();
  const vehicle = useVehicleStore();
  const locationStore = useLocationStore();

  // API state
  const [apiConfigured, setApiConfigured] = useState(false);

  // GPS Location state
  const [locationPermission, setLocationPermission] = useState<boolean | null>(
    null
  );
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [currentGpsLocation, setCurrentGpsLocation] =
    useState<SelectedLocation | null>(null);

  // Search state
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PlacePrediction[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchingFor, setSearchingFor] = useState<"origin" | "destination">(
    "destination"
  );

  // Save location modal state
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [locationToSave, setLocationToSave] = useState<SelectedLocation | null>(
    null
  );
  const [saveLocationName, setSaveLocationName] = useState("");
  const [saveLocationIcon, setSaveLocationIcon] =
    useState<SavedLocation["icon"]>("location");

  // Location state
  const [originLocation, setOriginLocation] = useState<SelectedLocation>({
    name: "Current Location",
    address: "Getting location...",
    lat: 18.5204,
    lng: 73.8567,
  });
  const [destinationLocation, setDestinationLocation] =
    useState<SelectedLocation | null>(null);

  // Route state
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);

  // Weather state
  const [weather, setWeather] = useState<WeatherData | null>(null);

  // Trip settings state - initialized from vehicle store settings
  const [showTripSettings, setShowTripSettings] = useState(false);
  const [tripSettings, setTripSettings] = useState<TripSettings>(() =>
    createTripSettingsFromVehicle(vehicle)
  );

  // Request location permission and get current location
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status === "granted");

      if (status === "granted") {
        await getCurrentGpsLocation();
      }
    })();
  }, []);

  // Get current GPS location
  const getCurrentGpsLocation = async () => {
    setIsGettingLocation(true);
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const gpsLocation: SelectedLocation = {
        name: "Current Location",
        address: `${location.coords.latitude.toFixed(
          4
        )}, ${location.coords.longitude.toFixed(4)}`,
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      };

      setCurrentGpsLocation(gpsLocation);
      setOriginLocation(gpsLocation);

      // Fetch weather for current location
      getCurrentWeather(
        location.coords.latitude,
        location.coords.longitude
      ).then(setWeather);
    } catch (error) {
      console.error("Error getting location:", error);
      Alert.alert(
        "Location Error",
        "Could not get your current location. Using default."
      );
    } finally {
      setIsGettingLocation(false);
    }
  };

  // Check API configuration
  useEffect(() => {
    setApiConfigured(isGoogleMapsConfigured());
  }, []);

  // Note: Trip settings are initialized from vehicle store once on mount.
  // They don't auto-sync because user may have customized them for this trip.
  // Use "Reset" button in Trip Settings modal to re-sync with vehicle settings.

  // Debounced search
  useEffect(() => {
    if (!showSearch || !apiConfigured) return;

    const timer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        const results = await searchPlaces(searchQuery, {
          lat: originLocation.lat,
          lng: originLocation.lng,
        });
        setSearchResults(results);
        setIsSearching(false);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, showSearch, apiConfigured]);

  const estimatedRange = Math.round(
    (vehicle.currentSoC / 100) *
      vehicle.variant.realWorldRange *
      (vehicle.batteryHealth / 100)
  );

  // Handle place selection from Google API
  const handlePlaceSelect = useCallback(
    async (prediction: PlacePrediction) => {
      setShowSearch(false);
      setIsLoadingRoute(true);

      try {
        const details = await getPlaceDetails(prediction.placeId);
        if (!details) {
          Alert.alert("Error", "Could not get place details");
          setIsLoadingRoute(false);
          return;
        }

        const selectedLocation: SelectedLocation = {
          name: details.name,
          address: details.address,
          lat: details.lat,
          lng: details.lng,
        };

        // Add to recent searches
        locationStore.addRecentSearch({
          name: details.name,
          address: details.address,
          lat: details.lat,
          lng: details.lng,
        });

        // Handle based on what we're searching for
        if (searchingFor === "origin") {
          setOriginLocation(selectedLocation);
          // Fetch weather for new origin
          getCurrentWeather(selectedLocation.lat, selectedLocation.lng).then(
            setWeather
          );

          // If destination exists, recalculate route
          if (destinationLocation) {
            const { result: directions, error } = await getDirections(
              { lat: selectedLocation.lat, lng: selectedLocation.lng },
              { lat: destinationLocation.lat, lng: destinationLocation.lng }
            );

            if (directions) {
              setRouteResult({
                distance: Math.round(directions.distance),
                duration: directions.duration,
                durationInTraffic: directions.durationInTraffic,
                trafficCondition: directions.trafficCondition,
                elevationGain: directions.elevationGain,
                elevationLoss: directions.elevationLoss,
                destination: destinationLocation,
              });
              // Auto-update trip settings with traffic condition from Google Maps
              setTripSettings((prev) => ({
                ...prev,
                trafficCondition: directions.trafficCondition,
              }));
            } else {
              if (error) {
                Alert.alert(
                  "Route Calculation",
                  `${error.message}\n\nUsing estimated distance instead.`,
                  [{ text: "OK" }]
                );
              }
              setRouteResult(
                createFallbackRoute(destinationLocation, selectedLocation)
              );
            }
          }
          setIsLoadingRoute(false);
          return;
        }

        // Destination selection
        const destination = selectedLocation;
        setDestinationLocation(destination);

        // Get directions
        const { result: directions, error } = await getDirections(
          { lat: originLocation.lat, lng: originLocation.lng },
          { lat: destination.lat, lng: destination.lng }
        );

        if (directions) {
          setRouteResult({
            distance: Math.round(directions.distance),
            duration: directions.duration,
            durationInTraffic: directions.durationInTraffic,
            trafficCondition: directions.trafficCondition,
            elevationGain: directions.elevationGain,
            elevationLoss: directions.elevationLoss,
            destination,
          });
          // Auto-update trip settings with traffic condition from Google Maps
          setTripSettings((prev) => ({
            ...prev,
            trafficCondition: directions.trafficCondition,
          }));
        } else {
          // Show error if API failed, then use fallback
          if (error) {
            Alert.alert(
              "Route Calculation",
              `${error.message}\n\nUsing estimated distance instead.`,
              [{ text: "OK" }]
            );
          }
          // Fallback calculation
          setRouteResult(createFallbackRoute(destination, originLocation));
        }
      } catch (error) {
        console.error("Error:", error);
        Alert.alert("Error", "Failed to get route");
      } finally {
        setIsLoadingRoute(false);
        setSearchQuery("");
        setSearchResults([]);
      }
    },
    [originLocation, destinationLocation, searchingFor, locationStore]
  );

  // Handle saved location selection
  const handleSavedLocationSelect = useCallback(
    async (location: SavedLocation | SelectedLocation) => {
      setShowSearch(false);
      setIsLoadingRoute(true);

      const selectedLocation: SelectedLocation = {
        name: location.name,
        address: location.address,
        lat: location.lat,
        lng: location.lng,
      };

      // Add to recent searches if not from saved locations
      if (!("id" in location)) {
        locationStore.addRecentSearch(selectedLocation);
      }

      // Handle based on what we're searching for
      if (searchingFor === "origin") {
        setOriginLocation(selectedLocation);
        // Fetch weather for new origin
        getCurrentWeather(selectedLocation.lat, selectedLocation.lng).then(
          setWeather
        );

        // If destination exists, recalculate route
        if (destinationLocation) {
          if (apiConfigured) {
            const { result: directions, error } = await getDirections(
              { lat: selectedLocation.lat, lng: selectedLocation.lng },
              { lat: destinationLocation.lat, lng: destinationLocation.lng }
            );

            if (directions) {
              setRouteResult({
                distance: Math.round(directions.distance),
                duration: directions.duration,
                durationInTraffic: directions.durationInTraffic,
                trafficCondition: directions.trafficCondition,
                elevationGain: directions.elevationGain,
                elevationLoss: directions.elevationLoss,
                destination: destinationLocation,
              });
              setTripSettings((prev) => ({
                ...prev,
                trafficCondition: directions.trafficCondition,
              }));
              setIsLoadingRoute(false);
              return;
            }

            if (error) {
              Alert.alert(
                "Route Calculation",
                `${error.message}\n\nUsing estimated distance instead.`,
                [{ text: "OK" }]
              );
            }
          }
          setRouteResult(
            createFallbackRoute(destinationLocation, selectedLocation)
          );
        }
        setIsLoadingRoute(false);
        return;
      }

      // Destination selection
      const destination = selectedLocation;
      setDestinationLocation(destination);

      if (apiConfigured) {
        const { result: directions, error } = await getDirections(
          { lat: originLocation.lat, lng: originLocation.lng },
          { lat: destination.lat, lng: destination.lng }
        );

        if (directions) {
          setRouteResult({
            distance: Math.round(directions.distance),
            duration: directions.duration,
            durationInTraffic: directions.durationInTraffic,
            trafficCondition: directions.trafficCondition,
            elevationGain: directions.elevationGain,
            elevationLoss: directions.elevationLoss,
            destination,
          });
          setTripSettings((prev) => ({
            ...prev,
            trafficCondition: directions.trafficCondition,
          }));
          setIsLoadingRoute(false);
          return;
        }

        // Show error if API failed
        if (error) {
          Alert.alert(
            "Route Calculation",
            `${error.message}\n\nUsing estimated distance instead.`,
            [{ text: "OK" }]
          );
        }
      }

      // Fallback
      setRouteResult(createFallbackRoute(destination, originLocation));
      setIsLoadingRoute(false);
    },
    [
      originLocation,
      destinationLocation,
      apiConfigured,
      searchingFor,
      locationStore,
    ]
  );

  // Handle using current GPS location
  const handleUseCurrentLocation = useCallback(async () => {
    if (!currentGpsLocation && locationPermission) {
      await getCurrentGpsLocation();
    }

    if (currentGpsLocation) {
      setShowSearch(false);
      setOriginLocation(currentGpsLocation);
      getCurrentWeather(currentGpsLocation.lat, currentGpsLocation.lng).then(
        setWeather
      );

      // Recalculate route if destination exists
      if (destinationLocation) {
        setIsLoadingRoute(true);
        const { result: directions, error } = await getDirections(
          { lat: currentGpsLocation.lat, lng: currentGpsLocation.lng },
          { lat: destinationLocation.lat, lng: destinationLocation.lng }
        );

        if (directions) {
          setRouteResult({
            distance: Math.round(directions.distance),
            duration: directions.duration,
            durationInTraffic: directions.durationInTraffic,
            trafficCondition: directions.trafficCondition,
            elevationGain: directions.elevationGain,
            elevationLoss: directions.elevationLoss,
            destination: destinationLocation,
          });
          setTripSettings((prev) => ({
            ...prev,
            trafficCondition: directions.trafficCondition,
          }));
        } else {
          setRouteResult(
            createFallbackRoute(destinationLocation, currentGpsLocation)
          );
        }
        setIsLoadingRoute(false);
      }
    }
  }, [currentGpsLocation, locationPermission, destinationLocation]);

  // Open save location modal
  const handleOpenSaveModal = (location: SelectedLocation) => {
    setLocationToSave(location);
    setSaveLocationName(location.name);
    setSaveLocationIcon("location");
    setShowSaveModal(true);
  };

  // Save location
  const handleSaveLocation = () => {
    if (!locationToSave || !saveLocationName.trim()) {
      Alert.alert("Error", "Please enter a name for this location");
      return;
    }

    locationStore.addLocation({
      name: saveLocationName.trim(),
      address: locationToSave.address,
      lat: locationToSave.lat,
      lng: locationToSave.lng,
      icon: saveLocationIcon,
    });

    setShowSaveModal(false);
    setLocationToSave(null);
    setSaveLocationName("");
    Alert.alert(
      "Saved!",
      `${saveLocationName} has been saved to your locations.`
    );
  };

  // Delete saved location
  const handleDeleteLocation = (id: string, name: string) => {
    Alert.alert(
      "Delete Location",
      `Are you sure you want to delete "${name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => locationStore.removeLocation(id),
        },
      ]
    );
  };

  // Create fallback route using Haversine formula
  const createFallbackRoute = (
    destination: SelectedLocation,
    origin: SelectedLocation = originLocation
  ): RouteResult => {
    const R = 6371;
    const dLat = ((destination.lat - origin.lat) * Math.PI) / 180;
    const dLng = ((destination.lng - origin.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((origin.lat * Math.PI) / 180) *
        Math.cos((destination.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = Math.round(R * c * 1.3);

    return {
      distance,
      duration: Math.round(distance * 1.2),
      durationInTraffic: null,
      trafficCondition: "moderate", // Default when no traffic data
      destination,
    };
  };

  // Calculate comprehensive energy prediction using new calculator
  const prediction = useMemo((): RangePrediction | null => {
    if (!routeResult) return null;

    // Build route conditions from weather and elevation
    const routeConditions: Partial<RouteConditions> = {};
    if (weather) {
      routeConditions.temperature = weather.temperature;
      routeConditions.windSpeed = weather.windSpeed;
      routeConditions.windDirection = weather.windDirection;
      routeConditions.precipitation = weather.precipitation;
      routeConditions.humidity = weather.humidity;
      // Assume average headwind angle (can be enhanced with actual route direction)
      routeConditions.headwindAngle = 45;
    }

    // Add elevation data from route
    if (routeResult.elevationGain !== undefined) {
      routeConditions.elevationGain = routeResult.elevationGain;
    }
    if (routeResult.elevationLoss !== undefined) {
      routeConditions.elevationLoss = routeResult.elevationLoss;
    }

    // Use vehicle's battery temperature (from OBD or last sync)
    const settingsWithBatteryTemp = {
      ...tripSettings,
      batteryTemperature: vehicle.batteryTemperature,
    };

    // Calculate using comprehensive calculator
    return calculateRangePrediction(
      vehicle,
      routeResult.distance,
      settingsWithBatteryTemp,
      routeConditions
    );
  }, [routeResult, weather, vehicle, tripSettings]);

  const handleStartNavigation = () => {
    if (destinationLocation) {
      const url = `https://www.google.com/maps/dir/?api=1&origin=${originLocation.lat},${originLocation.lng}&destination=${destinationLocation.lat},${destinationLocation.lng}&travelmode=driving`;
      Linking.openURL(url);
    }
  };

  const handleClearRoute = () => {
    setRouteResult(null);
    setDestinationLocation(null);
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
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.screenTitle}>Route</Text>

        {/* API Status Banner */}
        {!apiConfigured && (
          <View style={[styles.apiBanner, shadowStyle]}>
            <Ionicons name="warning" size={18} color={colors.orange} />
            <Text style={styles.apiBannerText}>
              Google Maps API not configured. Using sample locations.
            </Text>
          </View>
        )}

        {/* Search Card */}
        <View style={[styles.searchCard, shadowStyle]}>
          <View style={styles.searchInputContainer}>
            <View style={styles.locationDots}>
              <View style={styles.currentDot} />
              <View style={styles.dotLine} />
              <View style={styles.destinationDot} />
            </View>
            <View style={styles.inputsContainer}>
              <TouchableOpacity
                style={styles.inputRow}
                onPress={() => {
                  setSearchingFor("origin");
                  setShowSearch(true);
                }}
                activeOpacity={0.6}
              >
                <Text style={styles.inputLabel}>From</Text>
                <Text style={styles.currentLocationText}>
                  {originLocation.name}
                </Text>
              </TouchableOpacity>
              <View style={styles.inputDivider} />
              <TouchableOpacity
                style={styles.destinationButton}
                onPress={() => {
                  setSearchingFor("destination");
                  setShowSearch(true);
                }}
                activeOpacity={0.6}
              >
                <Text style={styles.inputLabel}>To</Text>
                <Text
                  style={[
                    styles.destinationText,
                    !destinationLocation && styles.destinationPlaceholder,
                  ]}
                >
                  {destinationLocation
                    ? destinationLocation.name
                    : "Choose destination"}
                </Text>
              </TouchableOpacity>
            </View>
            {routeResult && (
              <TouchableOpacity
                style={styles.clearButton}
                onPress={handleClearRoute}
              >
                <Ionicons name="close-circle" size={24} color={colors.gray2} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Loading State */}
        {isLoadingRoute && (
          <View style={styles.routeSkeletonContainer}>
            <RouteLoadingSkeleton />
          </View>
        )}

        {/* Route Result */}
        {routeResult && prediction && !isLoadingRoute && (
          <>
            {/* Summary Card */}
            <View style={[styles.summaryCard, shadowStyle]}>
              <View style={styles.summaryHeader}>
                <View>
                  <Text style={styles.summaryTitle}>
                    {routeResult.destination.name}
                  </Text>
                  <Text style={styles.summarySubtitle}>
                    {routeResult.distance} km • ~{routeResult.duration} min
                    {routeResult.elevationGain !== undefined &&
                      routeResult.elevationGain > 0 &&
                      ` • ↑${routeResult.elevationGain}m`}
                    {routeResult.elevationLoss !== undefined &&
                      routeResult.elevationLoss > 0 &&
                      ` ↓${routeResult.elevationLoss}m`}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor: prediction.canComplete
                        ? colors.green + "20"
                        : colors.red + "20",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: prediction.canComplete
                          ? colors.green
                          : colors.red,
                      },
                    ]}
                  >
                    {prediction.canComplete ? "✓ Can Complete" : "⚠ Low Range"}
                  </Text>
                </View>
              </View>

              {/* Stats Grid */}
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Ionicons
                    name="battery-charging"
                    size={20}
                    color={colors.teal}
                  />
                  <Text style={styles.statValue}>
                    {prediction.estimatedEndSoC}%
                  </Text>
                  <Text style={styles.statLabel}>At Arrival</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="flash" size={20} color={colors.blue} />
                  <Text style={styles.statValue}>
                    {prediction.adjustedConsumption}
                  </Text>
                  <Text style={styles.statLabel}>Wh/km</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="navigate" size={20} color={colors.green} />
                  <Text style={styles.statValue}>
                    {prediction.remainingRangeAtDestination}
                  </Text>
                  <Text style={styles.statLabel}>km left</Text>
                </View>
              </View>

              {/* Energy Summary */}
              <View style={styles.energySummary}>
                <Text style={styles.energySummaryText}>
                  Energy needed: {prediction.totalEnergyNeeded} kWh • Base:{" "}
                  {prediction.baseConsumption} Wh/km
                </Text>
              </View>
            </View>

            {/* Trip Settings Button */}
            <TouchableOpacity
              style={[styles.tripSettingsButton, shadowStyle]}
              onPress={() => setShowTripSettings(true)}
              activeOpacity={0.7}
            >
              <View style={styles.tripSettingsLeft}>
                <Ionicons name="options" size={22} color={colors.blue} />
                <View>
                  <Text style={styles.tripSettingsTitle}>Trip Settings</Text>
                  <Text style={styles.tripSettingsSubtitle}>
                    {tripSettings.drivingStyle} mode •{" "}
                    {tripSettings.passengerCount} passenger(s) • Regen{" "}
                    {tripSettings.regenLevel}
                  </Text>
                </View>
              </View>
              <View style={styles.tripSettingsRight}>
                <Text
                  style={[
                    styles.impactBadgeText,
                    {
                      color:
                        prediction.totalImpactPercent >= 0
                          ? colors.orange
                          : colors.green,
                    },
                  ]}
                >
                  {prediction.totalImpactPercent >= 0 ? "+" : ""}
                  {prediction.totalImpactPercent}%
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={colors.gray1}
                />
              </View>
            </TouchableOpacity>

            {/* Range Impact Breakdown */}
            {prediction.impacts.length > 0 && (
              <View style={[styles.impactCard, shadowStyle]}>
                <Text style={styles.impactCardTitle}>Range Impact Factors</Text>
                {prediction.impacts
                  .filter((i) => i.impactPercent !== 0)
                  .slice(0, 5)
                  .map((impact, index) => (
                    <View key={index} style={styles.impactRow}>
                      <View style={styles.impactInfo}>
                        <Text style={styles.impactFactor}>{impact.factor}</Text>
                        <Text style={styles.impactDesc}>
                          {impact.description}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.impactValue,
                          {
                            color:
                              impact.impactPercent > 0
                                ? colors.orange
                                : colors.green,
                          },
                        ]}
                      >
                        {impact.impactPercent >= 0 ? "+" : ""}
                        {impact.impactPercent}%
                      </Text>
                    </View>
                  ))}
                {prediction.impacts.filter((i) => i.impactPercent !== 0)
                  .length > 5 && (
                  <TouchableOpacity
                    style={styles.showMoreButton}
                    onPress={() => setShowTripSettings(true)}
                  >
                    <Text style={styles.showMoreText}>
                      +
                      {prediction.impacts.filter((i) => i.impactPercent !== 0)
                        .length - 5}{" "}
                      more factors
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Weather Impact */}
            {weather && (
              <View style={[styles.weatherCard, shadowStyle]}>
                <View style={styles.weatherMain}>
                  <View
                    style={[
                      styles.weatherIconContainer,
                      { backgroundColor: colors.blue + "15" },
                    ]}
                  >
                    <Ionicons
                      name={getWeatherIcon(weather.icon) as any}
                      size={28}
                      color={colors.blue}
                    />
                  </View>
                  <View style={styles.weatherInfo}>
                    <Text style={styles.weatherTemp}>
                      {weather.temperature}°C
                    </Text>
                    <Text style={styles.weatherDesc}>
                      {weather.condition} • {weather.windSpeed} km/h wind
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Low Range Warning */}
            {!prediction.canComplete && (
              <View style={styles.warningCard}>
                <View style={styles.warningIconContainer}>
                  <Ionicons name="warning" size={24} color={colors.red} />
                </View>
                <View style={styles.warningContent}>
                  <Text style={styles.warningTitle}>Insufficient Range</Text>
                  <Text style={styles.warningText}>
                    You may not have enough charge. Consider charging before
                    departure.
                  </Text>
                </View>
              </View>
            )}

            {/* Start Navigation Button */}
            <TouchableOpacity
              style={[styles.navButton, shadowStyle]}
              onPress={handleStartNavigation}
              activeOpacity={0.8}
            >
              <Ionicons name="navigate" size={22} color={colors.white} />
              <Text style={styles.navButtonText}>Start Navigation</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Quick Destinations (when no route) */}
        {!routeResult && !isLoadingRoute && (
          <>
            <Text style={styles.sectionTitle}>Available Range</Text>
            <View style={styles.statsRow}>
              <View style={[styles.rangeStatCard, shadowStyle]}>
                <View
                  style={[
                    styles.statIconContainer,
                    { backgroundColor: colors.blue + "15" },
                  ]}
                >
                  <Ionicons name="speedometer" size={22} color={colors.blue} />
                </View>
                <Text style={styles.rangeStatValue}>{estimatedRange}</Text>
                <Text style={styles.rangeStatLabel}>km range</Text>
              </View>
              <View style={[styles.rangeStatCard, shadowStyle]}>
                <View
                  style={[
                    styles.statIconContainer,
                    { backgroundColor: colors.teal + "15" },
                  ]}
                >
                  <Ionicons
                    name="battery-charging"
                    size={22}
                    color={colors.teal}
                  />
                </View>
                <Text style={styles.rangeStatValue}>{vehicle.currentSoC}%</Text>
                <Text style={styles.rangeStatLabel}>charge</Text>
              </View>
            </View>

            {/* Quick Destinations Section */}
            <View style={styles.quickDestinationsHeader}>
              <Text style={styles.sectionTitle}>Quick Destinations</Text>
              <TouchableOpacity
                style={styles.addDestinationButton}
                onPress={() => {
                  setSearchingFor("destination");
                  setShowSearch(true);
                }}
              >
                <Ionicons name="add" size={20} color={colors.blue} />
                <Text style={styles.addDestinationText}>Add</Text>
              </TouchableOpacity>
            </View>

            {locationStore.savedLocations.length > 0 ? (
              <View style={[styles.destinationsCard, shadowStyle]}>
                {locationStore.savedLocations
                  .slice(0, 4)
                  .map((location, index) => (
                    <TouchableOpacity
                      key={location.id}
                      style={[
                        styles.destinationItem,
                        index <
                          Math.min(locationStore.savedLocations.length, 4) -
                            1 && styles.destinationItemBorder,
                      ]}
                      activeOpacity={0.6}
                      onPress={() => handleSavedLocationSelect(location)}
                    >
                      <View
                        style={[
                          styles.destinationIcon,
                          { backgroundColor: colors.teal + "15" },
                        ]}
                      >
                        <Ionicons
                          name={location.icon || "location"}
                          size={20}
                          color={colors.teal}
                        />
                      </View>
                      <View style={styles.destinationTextContainer}>
                        <Text style={styles.destinationName}>
                          {location.name}
                        </Text>
                        <Text
                          style={styles.destinationAddress}
                          numberOfLines={1}
                        >
                          {location.address}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={colors.gray2}
                      />
                    </TouchableOpacity>
                  ))}
              </View>
            ) : (
              <View style={[styles.emptyDestinationsCard, shadowStyle]}>
                <Ionicons
                  name="bookmark-outline"
                  size={36}
                  color={colors.gray2}
                />
                <Text style={styles.emptyDestinationsTitle}>
                  No Saved Destinations
                </Text>
                <Text style={styles.emptyDestinationsText}>
                  Search for places and save them for quick access
                </Text>
                <TouchableOpacity
                  style={styles.searchDestinationButton}
                  onPress={() => {
                    setSearchingFor("destination");
                    setShowSearch(true);
                  }}
                >
                  <Ionicons name="search" size={18} color={colors.white} />
                  <Text style={styles.searchDestinationButtonText}>
                    Search Destinations
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Search Modal */}
      <Modal
        visible={showSearch}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top }]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowSearch(false)}>
              <Ionicons name="close" size={28} color={colors.blue} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {searchingFor === "origin"
                ? "Choose Starting Point"
                : "Choose Destination"}
            </Text>
            <View style={{ width: 28 }} />
          </View>

          {/* Search Input */}
          <View style={styles.searchInputWrapper}>
            <Ionicons name="search" size={20} color={colors.gray1} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for a place..."
              placeholderTextColor={colors.gray1}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
            {isSearching && (
              <ActivityIndicator size="small" color={colors.blue} />
            )}
          </View>

          <ScrollView
            style={styles.searchScrollView}
            showsVerticalScrollIndicator={false}
          >
            {/* Current Location Option (only for origin) */}
            {searchingFor === "origin" && !searchQuery && (
              <>
                <Text style={styles.modalSectionTitle}>Current Location</Text>
                <TouchableOpacity
                  style={styles.resultItem}
                  onPress={handleUseCurrentLocation}
                  disabled={isGettingLocation}
                >
                  <View
                    style={[
                      styles.locationIconCircle,
                      { backgroundColor: colors.green + "20" },
                    ]}
                  >
                    <Ionicons name="navigate" size={18} color={colors.green} />
                  </View>
                  <View style={styles.resultTextContainer}>
                    <Text style={styles.resultMainText}>
                      Use Current Location
                    </Text>
                    <Text style={styles.resultSecondaryText}>
                      {isGettingLocation
                        ? "Getting location..."
                        : currentGpsLocation
                        ? currentGpsLocation.address
                        : locationPermission === false
                        ? "Location permission denied"
                        : "Tap to get GPS location"}
                    </Text>
                  </View>
                  {isGettingLocation && (
                    <ActivityIndicator size="small" color={colors.green} />
                  )}
                </TouchableOpacity>
              </>
            )}

            {/* Search Loading State - only show when no results available */}
            {isSearching &&
              searchQuery.length > 0 &&
              searchResults.length === 0 && (
                <View style={styles.searchSkeletonContainer}>
                  <SearchResultsSkeleton count={3} />
                </View>
              )}

            {/* Google Places Results */}
            {apiConfigured && searchResults.length > 0 && (
              <>
                <Text style={styles.modalSectionTitle}>Search Results</Text>
                {searchResults.map((item) => (
                  <View key={item.placeId} style={styles.resultItemWithAction}>
                    <TouchableOpacity
                      style={styles.resultItemMain}
                      onPress={() => handlePlaceSelect(item)}
                    >
                      <View
                        style={[
                          styles.locationIconCircle,
                          { backgroundColor: colors.blue + "20" },
                        ]}
                      >
                        <Ionicons
                          name="location"
                          size={18}
                          color={colors.blue}
                        />
                      </View>
                      <View style={styles.resultTextContainer}>
                        <Text style={styles.resultMainText}>
                          {item.mainText}
                        </Text>
                        <Text style={styles.resultSecondaryText}>
                          {item.secondaryText}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}

            {/* Saved Locations */}
            {!searchQuery && locationStore.savedLocations.length > 0 && (
              <>
                <Text style={styles.modalSectionTitle}>Saved Locations</Text>
                {locationStore.savedLocations.map((location) => (
                  <View key={location.id} style={styles.resultItemWithAction}>
                    <TouchableOpacity
                      style={styles.resultItemMain}
                      onPress={() => handleSavedLocationSelect(location)}
                    >
                      <View
                        style={[
                          styles.locationIconCircle,
                          { backgroundColor: colors.teal + "20" },
                        ]}
                      >
                        <Ionicons
                          name={location.icon || "location"}
                          size={18}
                          color={colors.teal}
                        />
                      </View>
                      <View style={styles.resultTextContainer}>
                        <Text style={styles.resultMainText}>
                          {location.name}
                        </Text>
                        <Text style={styles.resultSecondaryText}>
                          {location.address}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.resultItemAction}
                      onPress={() =>
                        handleDeleteLocation(location.id, location.name)
                      }
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={colors.red}
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}

            {/* Recent Searches */}
            {!searchQuery && locationStore.recentSearches.length > 0 && (
              <>
                <View style={styles.sectionTitleRow}>
                  <Text style={styles.modalSectionTitle}>Recent</Text>
                  <TouchableOpacity
                    onPress={() => locationStore.clearRecentSearches()}
                  >
                    <Text style={styles.clearText}>Clear</Text>
                  </TouchableOpacity>
                </View>
                {locationStore.recentSearches.slice(0, 5).map((location) => (
                  <View key={location.id} style={styles.resultItemWithAction}>
                    <TouchableOpacity
                      style={styles.resultItemMain}
                      onPress={() => handleSavedLocationSelect(location)}
                    >
                      <View
                        style={[
                          styles.locationIconCircle,
                          { backgroundColor: colors.gray3 },
                        ]}
                      >
                        <Ionicons
                          name="time-outline"
                          size={18}
                          color={colors.gray1}
                        />
                      </View>
                      <View style={styles.resultTextContainer}>
                        <Text style={styles.resultMainText}>
                          {location.name}
                        </Text>
                        <Text style={styles.resultSecondaryText}>
                          {location.address}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.resultItemAction}
                      onPress={() => handleOpenSaveModal(location)}
                    >
                      <Ionicons
                        name="bookmark-outline"
                        size={18}
                        color={colors.blue}
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}

            {/* No saved locations hint */}
            {!searchQuery &&
              locationStore.savedLocations.length === 0 &&
              locationStore.recentSearches.length === 0 && (
                <View style={styles.emptyStateContainer}>
                  <Ionicons
                    name="bookmark-outline"
                    size={48}
                    color={colors.gray2}
                  />
                  <Text style={styles.emptyStateTitle}>No Saved Locations</Text>
                  <Text style={styles.emptyStateText}>
                    Search for a place and tap the bookmark icon to save it for
                    quick access.
                  </Text>
                </View>
              )}

            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </Modal>

      {/* Trip Settings Modal */}
      <Modal
        visible={showTripSettings}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top }]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowTripSettings(false)}>
              <Ionicons name="close" size={28} color={colors.blue} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Trip Settings</Text>
            <TouchableOpacity
              onPress={() =>
                setTripSettings(createTripSettingsFromVehicle(vehicle))
              }
            >
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.settingsScroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Driving Style */}
            <Text style={styles.settingsSectionTitle}>Driving Style</Text>
            <View style={styles.segmentedControl}>
              {(["eco", "normal", "sport"] as const).map((style) => (
                <TouchableOpacity
                  key={style}
                  style={[
                    styles.segmentButton,
                    tripSettings.drivingStyle === style &&
                      styles.segmentButtonActive,
                  ]}
                  onPress={() =>
                    setTripSettings((prev) => ({
                      ...prev,
                      drivingStyle: style,
                    }))
                  }
                >
                  <Text
                    style={[
                      styles.segmentText,
                      tripSettings.drivingStyle === style &&
                        styles.segmentTextActive,
                    ]}
                  >
                    {style.charAt(0).toUpperCase() + style.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Average Speed */}
            <Text style={styles.settingsSectionTitle}>
              Average Speed: {tripSettings.averageSpeed} km/h
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={30}
              maximumValue={140}
              step={5}
              value={tripSettings.averageSpeed}
              onValueChange={(value) =>
                setTripSettings((prev) => ({ ...prev, averageSpeed: value }))
              }
              minimumTrackTintColor={colors.blue}
              maximumTrackTintColor={colors.gray3}
              thumbTintColor={colors.blue}
            />

            {/* Traffic Condition */}
            <View style={styles.trafficSection}>
              <View style={styles.trafficHeader}>
                <Text style={styles.settingsSectionTitle}>
                  Traffic Condition
                </Text>
                {routeResult?.durationInTraffic && (
                  <View style={styles.trafficBadge}>
                    <Ionicons name="car" size={14} color={colors.blue} />
                    <Text style={styles.trafficBadgeText}>Live</Text>
                  </View>
                )}
              </View>
              {routeResult?.durationInTraffic && (
                <Text style={styles.trafficHint}>
                  Auto-detected from Google Maps •{" "}
                  {routeResult.durationInTraffic} min with traffic
                </Text>
              )}
            </View>
            <View style={styles.segmentedControl}>
              {(["light", "moderate", "heavy"] as const).map((traffic) => (
                <TouchableOpacity
                  key={traffic}
                  style={[
                    styles.segmentButton,
                    tripSettings.trafficCondition === traffic &&
                      styles.segmentButtonActive,
                  ]}
                  onPress={() =>
                    setTripSettings((prev) => ({
                      ...prev,
                      trafficCondition: traffic,
                    }))
                  }
                >
                  <Text
                    style={[
                      styles.segmentText,
                      tripSettings.trafficCondition === traffic &&
                        styles.segmentTextActive,
                    ]}
                  >
                    {traffic.charAt(0).toUpperCase() + traffic.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Climate Control */}
            <Text style={styles.settingsSectionTitle}>Climate Control</Text>
            <View style={styles.segmentedControl}>
              {(["off", "cooling", "heating"] as const).map((mode) => (
                <TouchableOpacity
                  key={mode}
                  style={[
                    styles.segmentButton,
                    tripSettings.hvacMode === mode &&
                      styles.segmentButtonActive,
                  ]}
                  onPress={() =>
                    setTripSettings((prev) => ({ ...prev, hvacMode: mode }))
                  }
                >
                  <Ionicons
                    name={
                      mode === "off"
                        ? "power"
                        : mode === "cooling"
                        ? "snow"
                        : "flame"
                    }
                    size={16}
                    color={
                      tripSettings.hvacMode === mode
                        ? colors.white
                        : colors.gray1
                    }
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      tripSettings.hvacMode === mode &&
                        styles.segmentTextActive,
                    ]}
                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {tripSettings.hvacMode !== "off" && (
              <View style={styles.settingsRow}>
                <Text style={styles.settingsLabel}>
                  Pre-conditioned while plugged in
                </Text>
                <Switch
                  value={tripSettings.cabinPreconditioning}
                  onValueChange={(value) =>
                    setTripSettings((prev) => ({
                      ...prev,
                      cabinPreconditioning: value,
                    }))
                  }
                  trackColor={{ false: colors.gray3, true: colors.blue + "80" }}
                  thumbColor={
                    tripSettings.cabinPreconditioning
                      ? colors.blue
                      : colors.gray2
                  }
                />
              </View>
            )}

            {/* Regenerative Braking */}
            <Text style={styles.settingsSectionTitle}>
              Regenerative Braking: Level {tripSettings.regenLevel}
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={3}
              step={1}
              value={tripSettings.regenLevel}
              onValueChange={(value) =>
                setTripSettings((prev) => ({
                  ...prev,
                  regenLevel: value as TripSettings["regenLevel"],
                }))
              }
              minimumTrackTintColor={colors.green}
              maximumTrackTintColor={colors.gray3}
              thumbTintColor={colors.green}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>Off</Text>
              <Text style={styles.sliderLabel}>Low</Text>
              <Text style={styles.sliderLabel}>Med</Text>
              <Text style={styles.sliderLabel}>High</Text>
            </View>

            {/* Passengers & Cargo */}
            <Text style={styles.settingsSectionTitle}>
              Passengers: {tripSettings.passengerCount}
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={1}
              maximumValue={5}
              step={1}
              value={tripSettings.passengerCount}
              onValueChange={(value) =>
                setTripSettings((prev) => ({ ...prev, passengerCount: value }))
              }
              minimumTrackTintColor={colors.blue}
              maximumTrackTintColor={colors.gray3}
              thumbTintColor={colors.blue}
            />

            <Text style={styles.settingsSectionTitle}>
              Cargo Weight: {tripSettings.cargoWeight} kg
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={200}
              step={10}
              value={tripSettings.cargoWeight}
              onValueChange={(value) =>
                setTripSettings((prev) => ({ ...prev, cargoWeight: value }))
              }
              minimumTrackTintColor={colors.orange}
              maximumTrackTintColor={colors.gray3}
              thumbTintColor={colors.orange}
            />

            {/* Tire Pressure */}
            <Text style={styles.settingsSectionTitle}>Tire Pressure</Text>
            <View style={styles.segmentedControl}>
              {(["low", "optimal", "high"] as const).map((pressure) => (
                <TouchableOpacity
                  key={pressure}
                  style={[
                    styles.segmentButton,
                    tripSettings.tirePressure === pressure &&
                      styles.segmentButtonActive,
                  ]}
                  onPress={() =>
                    setTripSettings((prev) => ({
                      ...prev,
                      tirePressure: pressure,
                    }))
                  }
                >
                  <Text
                    style={[
                      styles.segmentText,
                      tripSettings.tirePressure === pressure &&
                        styles.segmentTextActive,
                    ]}
                  >
                    {pressure.charAt(0).toUpperCase() + pressure.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Road Surface */}
            <Text style={styles.settingsSectionTitle}>Road Surface</Text>
            <View style={styles.segmentedControl}>
              {(["dry", "wet", "rough"] as const).map((surface) => (
                <TouchableOpacity
                  key={surface}
                  style={[
                    styles.segmentButton,
                    tripSettings.roadSurface === surface &&
                      styles.segmentButtonActive,
                  ]}
                  onPress={() =>
                    setTripSettings((prev) => ({
                      ...prev,
                      roadSurface: surface,
                    }))
                  }
                >
                  <Text
                    style={[
                      styles.segmentText,
                      tripSettings.roadSurface === surface &&
                        styles.segmentTextActive,
                    ]}
                  >
                    {surface.charAt(0).toUpperCase() + surface.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Auxiliary Loads - only significant ones that affect main battery */}
            <View style={styles.settingsRow}>
              <View>
                <Text style={styles.settingsLabel}>Heated Seats</Text>
                <Text style={styles.settingsHint}>
                  Uses ~150W from main battery
                </Text>
              </View>
              <Switch
                value={tripSettings.heatedSeats}
                onValueChange={(value) =>
                  setTripSettings((prev) => ({ ...prev, heatedSeats: value }))
                }
                trackColor={{ false: colors.gray3, true: colors.blue + "80" }}
                thumbColor={
                  tripSettings.heatedSeats ? colors.blue : colors.gray2
                }
              />
            </View>

            {/* Battery Temperature Display (from OBD/vehicle) */}
            <View style={styles.batteryTempInfo}>
              <View style={styles.batteryTempRow}>
                <Text style={styles.settingsSectionTitle}>
                  Battery Temperature
                </Text>
                <View style={styles.batteryTempBadge}>
                  <Ionicons
                    name="thermometer"
                    size={16}
                    color={colors.orange}
                  />
                  <Text style={styles.batteryTempValue}>
                    {vehicle.batteryTemperature}°C
                  </Text>
                </View>
              </View>
              <Text style={styles.batteryTempHint}>
                {vehicle.isConnected
                  ? "Live from OBD"
                  : "From last sync • Connect OBD for live data"}
              </Text>
            </View>

            {/* All Impact Factors */}
            {prediction && prediction.impacts.length > 0 && (
              <>
                <Text style={styles.settingsSectionTitle}>
                  All Impact Factors
                </Text>
                <View style={styles.allImpactsContainer}>
                  {prediction.impacts.map((impact, index) => (
                    <View
                      key={index}
                      style={[
                        styles.impactRowModal,
                        impact.impactPercent === 0 && styles.impactRowNeutral,
                      ]}
                    >
                      <View style={styles.impactInfoModal}>
                        <Text
                          style={[
                            styles.impactFactorModal,
                            impact.impactPercent === 0 &&
                              styles.impactTextNeutral,
                          ]}
                        >
                          {impact.factor}
                        </Text>
                        <Text
                          style={[
                            styles.impactDescModal,
                            impact.impactPercent === 0 &&
                              styles.impactTextNeutral,
                          ]}
                        >
                          {impact.description}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.impactValueModal,
                          {
                            color:
                              impact.impactPercent > 0
                                ? colors.orange
                                : impact.impactPercent < 0
                                ? colors.green
                                : colors.gray2,
                          },
                        ]}
                      >
                        {impact.impactPercent === 0
                          ? "0%"
                          : `${impact.impactPercent >= 0 ? "+" : ""}${
                              impact.impactPercent
                            }%`}
                      </Text>
                    </View>
                  ))}
                  <View style={styles.totalImpactRow}>
                    <Text style={styles.totalImpactLabel}>Total Impact</Text>
                    <Text
                      style={[
                        styles.totalImpactValue,
                        {
                          color:
                            prediction.totalImpactPercent >= 0
                              ? colors.orange
                              : colors.green,
                        },
                      ]}
                    >
                      {prediction.totalImpactPercent >= 0 ? "+" : ""}
                      {prediction.totalImpactPercent}%
                    </Text>
                  </View>
                </View>
              </>
            )}

            <View style={{ height: 120 }} />
          </ScrollView>

          {/* Fixed bottom buttons */}
          <View
            style={[
              styles.tripSettingsButtons,
              { paddingBottom: insets.bottom + spacing.md },
            ]}
          >
            <TouchableOpacity
              style={styles.saveSettingsButton}
              onPress={() => {
                Alert.alert(
                  "Save Trip Preset",
                  "Save these settings as a preset for future trips?",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Save",
                      onPress: () => {
                        // TODO: Implement trip settings presets
                        Alert.alert(
                          "Saved!",
                          "Trip settings saved as preset.\n\n(Feature coming soon)"
                        );
                      },
                    },
                  ]
                );
              }}
            >
              <Ionicons name="bookmark-outline" size={20} color={colors.blue} />
              <Text style={styles.saveSettingsButtonText}>Save Preset</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.applySettingsButton}
              onPress={() => setShowTripSettings(false)}
            >
              <Ionicons name="checkmark" size={20} color={colors.white} />
              <Text style={styles.applySettingsButtonText}>Apply Settings</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Save Location Modal */}
      <Modal visible={showSaveModal} animationType="fade" transparent>
        <View style={styles.saveModalOverlay}>
          <View style={styles.saveModalContent}>
            <Text style={styles.saveModalTitle}>Save Location</Text>

            {locationToSave && (
              <Text style={styles.saveModalAddress}>
                {locationToSave.address}
              </Text>
            )}

            <TextInput
              style={styles.saveModalInput}
              placeholder="Location name (e.g., Home, Work)"
              placeholderTextColor={colors.gray1}
              value={saveLocationName}
              onChangeText={setSaveLocationName}
            />

            <Text style={styles.saveModalLabel}>Choose an icon</Text>
            <View style={styles.iconPicker}>
              {LOCATION_ICONS.map((icon) => (
                <TouchableOpacity
                  key={icon}
                  style={[
                    styles.iconPickerItem,
                    saveLocationIcon === icon && styles.iconPickerItemActive,
                  ]}
                  onPress={() => setSaveLocationIcon(icon as any)}
                >
                  <Ionicons
                    name={icon as any}
                    size={24}
                    color={
                      saveLocationIcon === icon ? colors.blue : colors.gray1
                    }
                  />
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.saveModalButtons}>
              <TouchableOpacity
                style={styles.saveModalCancelButton}
                onPress={() => {
                  setShowSaveModal(false);
                  setLocationToSave(null);
                  setSaveLocationName("");
                }}
              >
                <Text style={styles.saveModalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.saveModalSaveButton,
                  !saveLocationName.trim() &&
                    styles.saveModalSaveButtonDisabled,
                ]}
                onPress={handleSaveLocation}
                disabled={!saveLocationName.trim()}
              >
                <Text style={styles.saveModalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  apiBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.orange + "15",
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  apiBannerText: {
    flex: 1,
    fontSize: 13,
    color: colors.orange,
  },
  searchCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  searchInputContainer: {
    flexDirection: "row",
  },
  locationDots: {
    alignItems: "center",
    marginRight: spacing.md,
    paddingTop: 8,
  },
  currentDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.green,
  },
  dotLine: {
    width: 2,
    height: 32,
    backgroundColor: colors.gray3,
    marginVertical: 4,
  },
  destinationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.red,
  },
  inputsContainer: {
    flex: 1,
  },
  inputRow: {
    paddingVertical: spacing.sm,
  },
  inputLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  currentLocationText: {
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: "500",
  },
  inputDivider: {
    height: 1,
    backgroundColor: colors.separator,
    marginVertical: spacing.xs,
  },
  destinationButton: {
    paddingVertical: spacing.sm,
  },
  destinationText: {
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: "500",
  },
  destinationPlaceholder: {
    color: colors.gray1,
    fontWeight: "400",
  },
  clearButton: {
    padding: spacing.xs,
    marginLeft: spacing.sm,
    alignSelf: "center",
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.sm,
  },
  loadingText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  summaryCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginTop: spacing.lg,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.md,
  },
  summaryTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  summarySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "600",
  },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  weatherCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginTop: spacing.md,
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
    fontSize: 24,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  weatherDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  weatherImpact: {
    alignItems: "flex-end",
  },
  weatherImpactValue: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.orange,
  },
  weatherImpactLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  warningCard: {
    backgroundColor: colors.red + "10",
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.red + "30",
  },
  warningIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.red + "20",
    alignItems: "center",
    justifyContent: "center",
  },
  warningContent: {
    flex: 1,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.red,
  },
  warningText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  navButton: {
    backgroundColor: colors.blue,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  navButtonText: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.white,
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  rangeStatCard: {
    flex: 1,
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: "center",
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  rangeStatValue: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  rangeStatLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  destinationsCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    overflow: "hidden",
  },
  destinationItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
  },
  destinationItemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  destinationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  destinationTextContainer: {
    flex: 1,
  },
  destinationName: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  destinationAddress: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.backgroundPrimary,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  searchInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  resultsList: {
    flex: 1,
  },
  resultItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  resultTextContainer: {
    flex: 1,
  },
  resultMainText: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  resultSecondaryText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Energy Summary
  energySummary: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
  },
  energySummaryText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
  },
  // Trip Settings Button
  tripSettingsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  tripSettingsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  tripSettingsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  tripSettingsSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  tripSettingsRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  impactBadgeText: {
    fontSize: 15,
    fontWeight: "600",
  },
  // Impact Card
  impactCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  impactCardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: spacing.md,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  impactRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  impactInfo: {
    flex: 1,
  },
  impactFactor: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  impactDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  impactValue: {
    fontSize: 15,
    fontWeight: "600",
    marginLeft: spacing.md,
  },
  showMoreButton: {
    paddingVertical: spacing.sm,
    alignItems: "center",
  },
  showMoreText: {
    fontSize: 14,
    color: colors.blue,
    fontWeight: "500",
  },
  // Trip Settings Modal
  resetText: {
    fontSize: 16,
    color: colors.blue,
    fontWeight: "500",
  },
  settingsScroll: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  settingsSectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  settingsSubTitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  segmentedControl: {
    flexDirection: "row",
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    padding: 4,
  },
  segmentButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  segmentButtonActive: {
    backgroundColor: colors.blue,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.white,
  },
  slider: {
    width: "100%",
    height: 40,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xs,
    marginTop: -spacing.sm,
  },
  sliderLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  settingsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  settingsLabel: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  // All Impacts in Modal
  allImpactsContainer: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  impactRowModal: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  impactRowNeutral: {
    opacity: 0.6,
  },
  impactTextNeutral: {
    color: colors.gray2,
  },
  impactInfoModal: {
    flex: 1,
  },
  impactFactorModal: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  impactDescModal: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  impactValueModal: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: spacing.sm,
  },
  totalImpactRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.md,
    marginTop: spacing.sm,
  },
  totalImpactLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  totalImpactValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  // Route Loading Skeleton Container
  routeSkeletonContainer: {
    marginTop: spacing.lg,
  },
  // Search Modal ScrollView
  searchScrollView: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  searchSkeletonContainer: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
  },
  // Location icon circle
  locationIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  // Result item with action button
  resultItemWithAction: {
    flexDirection: "row",
    alignItems: "center",
  },
  resultItemMain: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
  },
  resultItemAction: {
    padding: spacing.md,
    marginLeft: spacing.xs,
  },
  // Section title row (with clear button)
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  clearText: {
    fontSize: 14,
    color: colors.blue,
    fontWeight: "500",
  },
  // Empty state in search modal
  emptyStateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xl * 2,
    paddingHorizontal: spacing.xl,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  // Quick Destinations header
  quickDestinationsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  addDestinationButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  addDestinationText: {
    fontSize: 14,
    color: colors.blue,
    fontWeight: "600",
  },
  // Empty destinations card
  emptyDestinationsCard: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: "center",
  },
  emptyDestinationsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  emptyDestinationsText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  searchDestinationButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.blue,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
  },
  searchDestinationButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.white,
  },
  // Save Location Modal
  saveModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  saveModalContent: {
    backgroundColor: colors.backgroundPrimary,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    width: "100%",
    maxWidth: 340,
  },
  saveModalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: spacing.md,
  },
  saveModalAddress: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  saveModalInput: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  saveModalLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  iconPicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  iconPickerItem: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.backgroundSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  iconPickerItemActive: {
    backgroundColor: colors.blue + "20",
    borderWidth: 2,
    borderColor: colors.blue,
  },
  saveModalButtons: {
    flexDirection: "row",
    gap: spacing.md,
  },
  saveModalCancelButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: "center",
    borderRadius: borderRadius.lg,
    backgroundColor: colors.backgroundSecondary,
  },
  saveModalCancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  saveModalSaveButton: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: "center",
    borderRadius: borderRadius.lg,
    backgroundColor: colors.blue,
  },
  saveModalSaveButtonDisabled: {
    opacity: 0.5,
  },
  saveModalSaveText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.white,
  },
  // Battery Temperature Info (read-only from OBD)
  batteryTempInfo: {
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  batteryTempRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  batteryTempBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.orange + "15",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
  },
  batteryTempValue: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.orange,
  },
  batteryTempHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  // Traffic section with live badge
  trafficSection: {
    marginTop: spacing.md,
  },
  trafficHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  trafficBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.blue + "15",
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.md,
  },
  trafficBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.blue,
  },
  trafficHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  // Settings hint text
  settingsHint: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Trip Settings bottom buttons
  tripSettingsButtons: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.backgroundPrimary,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.separator,
  },
  saveSettingsButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.backgroundSecondary,
    borderWidth: 1,
    borderColor: colors.blue,
  },
  saveSettingsButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.blue,
  },
  applySettingsButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.blue,
  },
  applySettingsButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.white,
  },
});
