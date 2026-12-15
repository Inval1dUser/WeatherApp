export interface LocationSearchResult {
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  admin2?: string;
  country?: string;
}

/**
 * Searches Open-Meteo's geocoding service and returns up to ten matching places.
 * @throws {Error} If the request fails, finds no match, or returns invalid coordinates.
 */
export async function searchLocations(
  query: string,
): Promise<LocationSearchResult[]> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "10");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Location search failed. Please try again.");
  }

  const data: unknown = await response.json();
  if (
    typeof data !== "object" ||
    data === null ||
    !("results" in data) ||
    !Array.isArray(data.results) ||
    data.results.length === 0
  ) {
    throw new Error("No matching location found.");
  }

  return data.results.map((rawResult: unknown) => {
    if (
      typeof rawResult !== "object" ||
      rawResult === null ||
      !("name" in rawResult) ||
      typeof rawResult.name !== "string" ||
      !rawResult.name.trim() ||
      !("latitude" in rawResult) ||
      !("longitude" in rawResult) ||
      typeof rawResult.latitude !== "number" ||
      typeof rawResult.longitude !== "number" ||
      !Number.isFinite(rawResult.latitude) ||
      !Number.isFinite(rawResult.longitude) ||
      rawResult.latitude < -90 ||
      rawResult.latitude > 90 ||
      rawResult.longitude < -180 ||
      rawResult.longitude > 180
    ) {
      throw new Error("Location search returned invalid results.");
    }

    return {
      name: rawResult.name,
      latitude: rawResult.latitude,
      longitude: rawResult.longitude,
      admin1:
        "admin1" in rawResult && typeof rawResult.admin1 === "string"
          ? rawResult.admin1
          : undefined,
      admin2:
        "admin2" in rawResult && typeof rawResult.admin2 === "string"
          ? rawResult.admin2
          : undefined,
      country:
        "country" in rawResult && typeof rawResult.country === "string"
          ? rawResult.country
          : undefined,
    };
  });
}
