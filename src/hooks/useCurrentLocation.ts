import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";

interface CurrentLocationState {
  location: Location.LocationObject | null;
  address: string | null;
  isLoading: boolean;
  error: string | null;
  permissionStatus: Location.PermissionStatus | null;
}

interface UseCurrentLocationOptions {
  /** Whether to auto-fetch location on mount */
  autoFetch?: boolean;
  /** Whether to fetch address via reverse geocoding */
  includeAddress?: boolean;
  /** Timeout for location request in ms */
  timeout?: number;
}

interface UseCurrentLocationResult extends CurrentLocationState {
  getCurrentLocation: () => Promise<void>;
  requestPermission: () => Promise<boolean>;
  clearError: () => void;
}

const DEFAULT_TIMEOUT = 15000;

/**
 * Custom hook for getting current location with proper permission handling
 * Handles race conditions and cleanup on unmount
 */
export function useCurrentLocation(
  options: UseCurrentLocationOptions = {}
): UseCurrentLocationResult {
  const {
    autoFetch = false,
    includeAddress = true,
    timeout = DEFAULT_TIMEOUT,
  } = options;

  const [state, setState] = useState<CurrentLocationState>({
    location: null,
    address: null,
    isLoading: false,
    error: null,
    permissionStatus: null,
  });

  // Track if component is mounted to prevent state updates after unmount
  const isMountedRef = useRef(true);
  // Track current request to handle race conditions
  const currentRequestRef = useRef<number>(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!isMountedRef.current) return false;

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (isMountedRef.current) {
        setState((prev) => ({ ...prev, permissionStatus: status }));
      }

      return status === Location.PermissionStatus.GRANTED;
    } catch (error) {
      console.error("Error requesting location permission:", error);
      return false;
    }
  }, []);

  const getCurrentLocation = useCallback(async (): Promise<void> => {
    // Increment request counter to track this specific request
    const requestId = ++currentRequestRef.current;

    if (!isMountedRef.current) return;

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      // Check/request permission first
      let { status } = await Location.getForegroundPermissionsAsync();

      if (status !== Location.PermissionStatus.GRANTED) {
        const permissionResult =
          await Location.requestForegroundPermissionsAsync();
        status = permissionResult.status;

        // Check if this request is still current
        if (requestId !== currentRequestRef.current || !isMountedRef.current)
          return;

        if (status !== Location.PermissionStatus.GRANTED) {
          setState((prev) => ({
            ...prev,
            isLoading: false,
            error: "Location permission denied",
            permissionStatus: status,
          }));
          return;
        }
      }

      // Get current location with timeout
      const locationPromise = Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Location request timed out")),
          timeout
        )
      );

      const location = await Promise.race([locationPromise, timeoutPromise]);

      // Check if this request is still current
      if (requestId !== currentRequestRef.current || !isMountedRef.current)
        return;

      let address: string | null = null;

      if (includeAddress) {
        try {
          const [addressResult] = await Location.reverseGeocodeAsync({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          });

          if (
            addressResult &&
            requestId === currentRequestRef.current &&
            isMountedRef.current
          ) {
            const parts = [
              addressResult.name,
              addressResult.city,
              addressResult.region,
            ].filter(Boolean);
            address = parts.join(", ") || null;
          }
        } catch (geocodeError) {
          // Address lookup is optional, don't fail the whole operation
          console.warn("Reverse geocode failed:", geocodeError);
        }
      }

      // Final check before updating state
      if (requestId !== currentRequestRef.current || !isMountedRef.current)
        return;

      setState({
        location,
        address,
        isLoading: false,
        error: null,
        permissionStatus: Location.PermissionStatus.GRANTED,
      });
    } catch (error) {
      // Check if this request is still current
      if (requestId !== currentRequestRef.current || !isMountedRef.current)
        return;

      const errorMessage =
        error instanceof Error ? error.message : "Failed to get location";
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
    }
  }, [includeAddress, timeout]);

  const clearError = useCallback(() => {
    if (isMountedRef.current) {
      setState((prev) => ({ ...prev, error: null }));
    }
  }, []);

  // Auto-fetch on mount if enabled
  useEffect(() => {
    if (autoFetch) {
      getCurrentLocation();
    }
  }, [autoFetch, getCurrentLocation]);

  return {
    ...state,
    getCurrentLocation,
    requestPermission,
    clearError,
  };
}
