import { createContext, useContext, useEffect, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { reverseGeocode } from "../api/openmeteo/mapboxGeocoding";

export interface Location {
  lat: number;
  lon: number;
  name?: string;
}

interface LocationContextValue {
  location: Location;
  setLocation: Dispatch<SetStateAction<Location>>;
}

const initialLocation: Location = { lat: 40.77, lon: -74 };
const locationStorageKey = "weatherapp.lastLocation";
const LocationContext = createContext<LocationContextValue | null>(null);

function isLocation(value: unknown): value is Location {
  if (
    typeof value !== "object" ||
    value === null ||
    !("lat" in value) ||
    !("lon" in value) ||
    typeof value.lat !== "number" ||
    typeof value.lon !== "number"
  ) {
    return false;
  }

  if ("name" in value && typeof value.name !== "string") {
    return false;
  }

  return (
    Number.isFinite(value.lat) &&
    Number.isFinite(value.lon) &&
    value.lat >= -90 &&
    value.lat <= 90 &&
    value.lon >= -180 &&
    value.lon <= 180
  );
}

function getInitialLocation(): Location {
  try {
    const savedLocation = window.localStorage.getItem(locationStorageKey);
    if (!savedLocation) return initialLocation;

    const parsed: unknown = JSON.parse(savedLocation);
    if (isLocation(parsed)) return parsed;
    console.warn("Saved location is invalid; using the default location.");
  } catch (error) {
    console.warn("Could not read the saved location.", error);
  }

  return initialLocation;
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState(getInitialLocation);

  useEffect(() => {
    if (location.name) return;

    const controller = new AbortController();
    const { lat, lon } = location;

    reverseGeocode(lat, lon, controller.signal)
      .then((name) => {
        if (!name) return;
        setLocation((current) =>
          current.lat === lat && current.lon === lon && !current.name
            ? { ...current, name }
            : current,
        );
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.warn("Could not resolve the location name.", error);
        }
      });

    return () => controller.abort();
  }, [location]);

  useEffect(() => {
    try {
      window.localStorage.setItem(locationStorageKey, JSON.stringify(location));
    } catch (error) {
      console.error("Could not save the last location.", error);
    }
  }, [location]);

  return (
    <LocationContext.Provider value={{ location, setLocation }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error("useLocation must be used within a LocationProvider.");
  }
  return context;
}