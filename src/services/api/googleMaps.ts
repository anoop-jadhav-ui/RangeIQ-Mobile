// Google Maps API service for React Native
// Uses the same API key as the web app

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";

export interface PlacePrediction {
  placeId: string;
  mainText: string;
  secondaryText: string;
  description: string;
}

export interface PlaceDetails {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface DirectionsResult {
  distance: number; // in km
  duration: number; // in minutes
  durationInTraffic: number | null; // in minutes (with current traffic)
  trafficCondition: "light" | "moderate" | "heavy"; // derived from traffic delay
  polyline: { lat: number; lng: number }[];
  elevationGain: number; // total meters climbed
  elevationLoss: number; // total meters descended
  steps: {
    instruction: string;
    distance: number;
    duration: number;
  }[];
}

export interface ApiError {
  code: string;
  message: string;
}

// Human-readable error messages
const API_ERROR_MESSAGES: Record<string, string> = {
  REQUEST_DENIED:
    "Google Maps API access denied. Please enable the Directions API in Google Cloud Console.",
  OVER_QUERY_LIMIT:
    "API quota exceeded. Please try again later or check your billing settings.",
  INVALID_REQUEST: "Invalid request. Please try a different location.",
  UNKNOWN_ERROR: "An unexpected error occurred. Please try again.",
  ZERO_RESULTS: "No route found between these locations.",
  NOT_FOUND: "One or more locations could not be found.",
};

export function getApiErrorMessage(code: string): string {
  return API_ERROR_MESSAGES[code] || `API Error: ${code}`;
}

/**
 * Check if Google Maps API is configured
 */
export function isGoogleMapsConfigured(): boolean {
  return Boolean(GOOGLE_MAPS_API_KEY && GOOGLE_MAPS_API_KEY.length > 0);
}

/**
 * Search for places using Google Places Autocomplete
 */
export async function searchPlaces(
  query: string,
  location?: { lat: number; lng: number }
): Promise<PlacePrediction[]> {
  if (!isGoogleMapsConfigured() || !query.trim()) {
    return [];
  }

  try {
    let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
      query
    )}&key=${GOOGLE_MAPS_API_KEY}&components=country:in`;

    if (location) {
      url += `&location=${location.lat},${location.lng}&radius=50000`;
    }

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      console.error("Places API error:", data.status);
      return [];
    }

    return (data.predictions || []).map((prediction: any) => ({
      placeId: prediction.place_id,
      mainText:
        prediction.structured_formatting?.main_text || prediction.description,
      secondaryText: prediction.structured_formatting?.secondary_text || "",
      description: prediction.description,
    }));
  } catch (error) {
    console.error("Error searching places:", error);
    return [];
  }
}

/**
 * Get place details including coordinates
 */
export async function getPlaceDetails(
  placeId: string
): Promise<PlaceDetails | null> {
  if (!isGoogleMapsConfigured()) {
    return null;
  }

  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=place_id,name,formatted_address,geometry&key=${GOOGLE_MAPS_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== "OK") {
      console.error("Place Details API error:", data.status);
      return null;
    }

    const result = data.result;
    return {
      placeId: result.place_id,
      name: result.name,
      address: result.formatted_address,
      lat: result.geometry.location.lat,
      lng: result.geometry.location.lng,
    };
  } catch (error) {
    console.error("Error getting place details:", error);
    return null;
  }
}

/**
 * Fetch elevation data for a set of points along the route
 * Uses Open-Elevation API (free) as a fallback-friendly option
 * Samples the route at regular intervals to minimize API calls
 */
async function getRouteElevation(
  polyline: { lat: number; lng: number }[]
): Promise<{ elevationGain: number; elevationLoss: number }> {
  try {
    // Sample points along the route (max 100 points for API limits)
    const sampleCount = Math.min(polyline.length, 100);
    const step = Math.max(1, Math.floor(polyline.length / sampleCount));
    const sampledPoints = polyline.filter((_, i) => i % step === 0);

    // Use Open-Elevation API (free, no key required)
    const locations = sampledPoints.map((p) => `${p.lat},${p.lng}`).join("|");

    const response = await fetch(
      `https://api.open-elevation.com/api/v1/lookup?locations=${locations}`
    );

    if (!response.ok) {
      console.warn("Elevation API returned non-OK status");
      return { elevationGain: 0, elevationLoss: 0 };
    }

    const data = await response.json();

    if (!data.results || data.results.length < 2) {
      return { elevationGain: 0, elevationLoss: 0 };
    }

    // Calculate total elevation gain and loss
    let elevationGain = 0;
    let elevationLoss = 0;

    for (let i = 1; i < data.results.length; i++) {
      const diff = data.results[i].elevation - data.results[i - 1].elevation;
      if (diff > 0) {
        elevationGain += diff;
      } else {
        elevationLoss += Math.abs(diff);
      }
    }

    return {
      elevationGain: Math.round(elevationGain),
      elevationLoss: Math.round(elevationLoss),
    };
  } catch (error) {
    console.warn("Error fetching elevation data:", error);
    return { elevationGain: 0, elevationLoss: 0 };
  }
}

/**
 * Get directions between two points
 * Returns DirectionsResult on success, or throws an error with a user-friendly message
 * Includes real-time traffic data when available
 */
export async function getDirections(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
): Promise<{ result: DirectionsResult | null; error?: ApiError }> {
  if (!isGoogleMapsConfigured()) {
    return { result: null };
  }

  try {
    // Add departure_time=now to get traffic data
    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.lat},${destination.lng}&mode=driving&departure_time=now&traffic_model=best_guess&key=${GOOGLE_MAPS_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== "OK") {
      console.error("Directions API error:", data.status);
      return {
        result: null,
        error: {
          code: data.status,
          message: getApiErrorMessage(data.status),
        },
      };
    }

    const route = data.routes[0];
    const leg = route.legs[0];

    // Get duration in traffic if available
    const baseDuration = Math.round(leg.duration.value / 60);
    const durationInTraffic = leg.duration_in_traffic
      ? Math.round(leg.duration_in_traffic.value / 60)
      : null;

    // Determine traffic condition based on delay
    let trafficCondition: "light" | "moderate" | "heavy" = "moderate";
    if (durationInTraffic !== null) {
      const delayPercent =
        ((durationInTraffic - baseDuration) / baseDuration) * 100;
      if (delayPercent <= 10) {
        trafficCondition = "light";
      } else if (delayPercent <= 30) {
        trafficCondition = "moderate";
      } else {
        trafficCondition = "heavy";
      }
    }

    // Decode polyline and fetch elevation data
    const decodedPolyline = decodePolyline(route.overview_polyline.points);
    const { elevationGain, elevationLoss } = await getRouteElevation(
      decodedPolyline
    );

    return {
      result: {
        distance: leg.distance.value / 1000, // Convert to km
        duration: baseDuration, // Base duration without traffic
        durationInTraffic, // Duration with current traffic
        trafficCondition, // Derived traffic condition
        polyline: decodedPolyline,
        elevationGain, // Total meters climbed
        elevationLoss, // Total meters descended
        steps: leg.steps.map((step: any) => ({
          instruction: step.html_instructions.replace(/<[^>]*>/g, ""),
          distance: step.distance.value / 1000,
          duration: Math.round(step.duration.value / 60),
        })),
      },
    };
  } catch (error) {
    console.error("Error getting directions:", error);
    return {
      result: null,
      error: {
        code: "NETWORK_ERROR",
        message: "Network error. Please check your internet connection.",
      },
    };
  }
}

/**
 * Decode Google's encoded polyline format
 */
export function decodePolyline(
  encoded: string
): { lat: number; lng: number }[] {
  const points: { lat: number; lng: number }[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({
      lat: lat / 1e5,
      lng: lng / 1e5,
    });
  }

  return points;
}
