import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface SavedLocation {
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

  // Actions
  addLocation: (location: Omit<SavedLocation, "id" | "createdAt">) => void;
  updateLocation: (id: string, updates: Partial<SavedLocation>) => void;
  removeLocation: (id: string) => void;
  addRecentSearch: (
    location: Omit<SavedLocation, "id" | "createdAt" | "icon">
  ) => void;
  clearRecentSearches: () => void;
  getLocationById: (id: string) => SavedLocation | undefined;
}

const generateId = () =>
  `loc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const useLocationStore = create<LocationStore>()(
  persist(
    (set, get) => ({
      savedLocations: [],
      recentSearches: [],

      addLocation: (location) => {
        const newLocation: SavedLocation = {
          ...location,
          id: generateId(),
          icon: location.icon || "location",
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          savedLocations: [...state.savedLocations, newLocation],
        }));
      },

      updateLocation: (id, updates) => {
        set((state) => ({
          savedLocations: state.savedLocations.map((loc) =>
            loc.id === id ? { ...loc, ...updates } : loc
          ),
        }));
      },

      removeLocation: (id) => {
        set((state) => ({
          savedLocations: state.savedLocations.filter((loc) => loc.id !== id),
        }));
      },

      addRecentSearch: (location) => {
        const newRecent: SavedLocation = {
          ...location,
          id: generateId(),
          createdAt: new Date().toISOString(),
        };
        set((state) => {
          // Remove duplicate if exists
          const filtered = state.recentSearches.filter(
            (r) => !(r.lat === location.lat && r.lng === location.lng)
          );
          // Keep only last 10 recent searches
          const updated = [newRecent, ...filtered].slice(0, 10);
          return { recentSearches: updated };
        });
      },

      clearRecentSearches: () => {
        set({ recentSearches: [] });
      },

      getLocationById: (id) => {
        return get().savedLocations.find((loc) => loc.id === id);
      },
    }),
    {
      name: "rangeiq-locations",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
