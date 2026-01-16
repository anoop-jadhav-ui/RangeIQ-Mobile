import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWeather, WeatherData } from "../services/api/weather";

interface UseWeatherResult {
  weather: WeatherData | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  lastUpdated: Date | null;
}

interface UseWeatherOptions {
  /** Auto-fetch on mount */
  autoFetch?: boolean;
  /** Refresh interval in ms (0 = disabled) */
  refreshInterval?: number;
}

const DEFAULT_WEATHER: WeatherData = {
  temperature: 20,
  humidity: 50,
  windSpeed: 10,
  windDirection: 0,
  precipitation: 0,
  condition: "Clear sky",
  icon: "sunny",
};

/**
 * Custom hook for fetching weather data based on current location
 * Handles location permissions and provides fallback data
 */
export function useWeather(options: UseWeatherOptions = {}): UseWeatherResult {
  const { autoFetch = true, refreshInterval = 0 } = options;

  const [weather, setWeather] = useState<WeatherData | null>(DEFAULT_WEATHER);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const isMountedRef = useRef(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const fetchWeather = useCallback(async () => {
    if (!isMountedRef.current) return;

    // Set loading state - both for tracking
    setIsLoading(true);
    setError(null);

    try {
      // Check location permission
      const { status } = await Location.getForegroundPermissionsAsync();

      if (status !== Location.PermissionStatus.GRANTED) {
        // Try to get permission
        const { status: newStatus } =
          await Location.requestForegroundPermissionsAsync();
        if (newStatus !== Location.PermissionStatus.GRANTED) {
          if (isMountedRef.current) {
            setWeather(DEFAULT_WEATHER);
            setError("Location permission denied, using default weather");
            setIsLoading(false);
          }
          return;
        }
      }

      // Get current location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      if (!isMountedRef.current) return;

      // Fetch weather data
      const weatherData = await getCurrentWeather(
        location.coords.latitude,
        location.coords.longitude
      );

      if (!isMountedRef.current) return;

      if (weatherData) {
        setWeather(weatherData);
        setLastUpdated(new Date());
        setError(null);
      } else {
        setWeather(DEFAULT_WEATHER);
        setError("Failed to fetch weather, using default");
      }
    } catch (err) {
      if (!isMountedRef.current) return;

      console.error("Weather fetch error:", err);
      setWeather(DEFAULT_WEATHER);
      setError(err instanceof Error ? err.message : "Failed to fetch weather");
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  // Auto-fetch on mount
  useEffect(() => {
    if (autoFetch) {
      fetchWeather();
    }
  }, [autoFetch, fetchWeather]);

  // Set up refresh interval
  useEffect(() => {
    if (refreshInterval > 0) {
      intervalRef.current = setInterval(fetchWeather, refreshInterval);
      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [refreshInterval, fetchWeather]);

  return {
    weather,
    isLoading,
    error,
    refresh: fetchWeather,
    lastUpdated,
  };
}

export { WeatherData };
