import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { searchLocations } from "../src/api/openmeteo/Geocoding";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("searchLocations", () => {
  it("requests matching locations and returns the supported fields", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        results: [
          {
            name: "Portland",
            latitude: 45.5152,
            longitude: -122.6784,
            admin1: "Oregon",
            country: "United States",
          },
        ],
      }),
    );

    await expect(searchLocations("Portland")).resolves.toEqual([
      {
        name: "Portland",
        latitude: 45.5152,
        longitude: -122.6784,
        admin1: "Oregon",
        admin2: undefined,
        country: "United States",
      },
    ]);

    const requestUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(requestUrl.origin + requestUrl.pathname).toBe(
      "https://geocoding-api.open-meteo.com/v1/search",
    );
    expect(requestUrl.searchParams.get("name")).toBe("Portland");
    expect(requestUrl.searchParams.get("count")).toBe("10");
    expect(requestUrl.searchParams.get("language")).toBe("en");
    expect(requestUrl.searchParams.get("format")).toBe("json");
  });

  it("throws when the request fails", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

    await expect(searchLocations("Portland")).rejects.toThrow(
      "Location search failed. Please try again.",
    );
  });

  it("throws when the response has no matching locations", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ results: [] }));

    await expect(searchLocations("Unknown place")).rejects.toThrow(
      "No matching location found.",
    );
  });

  it("throws when a result has invalid coordinates", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        results: [{ name: "Portland", latitude: 91, longitude: -122 }],
      }),
    );

    await expect(searchLocations("Portland")).rejects.toThrow(
      "Location search returned invalid results.",
    );
  });
});
