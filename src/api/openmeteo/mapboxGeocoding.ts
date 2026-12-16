export async function reverseGeocode(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<string | null> {
  const accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error("Mapbox access token is not configured.");
  }

  const url = new URL(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json`,
  );
  url.searchParams.set("access_token", accessToken);
  url.searchParams.set("types", "place,locality");
  url.searchParams.set("limit", "1");

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Reverse geocoding failed with status ${response.status}.`);
  }

  const data: unknown = await response.json();
  if (
    typeof data !== "object" ||
    data === null ||
    !("features" in data) ||
    !Array.isArray(data.features)
  ) {
    throw new Error("Reverse geocoding returned an invalid response.");
  }

  const feature: unknown = data.features[0];
  if (
    typeof feature !== "object" ||
    feature === null ||
    !("text" in feature) ||
    typeof feature.text !== "string"
  ) {
    return null;
  }

  const place = feature.text.trim();
  if (!place) return null;

  const region = getRegionName(
    "context" in feature ? feature.context : undefined,
  );
  return region && region !== place ? `${place}, ${region}` : place;
}

function getRegionName(context: unknown): string | null {
  if (!Array.isArray(context)) return null;

  const region = context.find(
    (item: unknown) =>
      typeof item === "object" &&
      item !== null &&
      "id" in item &&
      typeof item.id === "string" &&
      item.id.startsWith("region.") &&
      "text" in item &&
      typeof item.text === "string",
  );

  return region && "text" in region ? region.text.trim() || null : null;
}
