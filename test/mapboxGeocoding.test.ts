import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reverseGeocode } from "../src/api/openmeteo/mapboxGeocoding";

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubEnv("VITE_MAPBOX_ACCESS_TOKEN", "test-token");
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("reverseGeocode", () => {
  it("returns the place with its region and passes the abort signal", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        features: [
          {
            text: "Portland",
            context: [{ id: "region.123", text: "Oregon" }],
          },
        ],
      }),
    );
    const controller = new AbortController();

    await expect(
      reverseGeocode(45.5152, -122.6784, controller.signal),
    ).resolves.toBe("Portland, Oregon");

    const [request, options] = fetchMock.mock.calls[0];
    const requestUrl = new URL(String(request));
    expect(requestUrl.pathname).toBe(
      "/geocoding/v5/mapbox.places/-122.6784,45.5152.json",
    );
    expect(requestUrl.searchParams.get("access_token")).toBe("test-token");
    expect(requestUrl.searchParams.get("types")).toBe("place,locality");
    expect(requestUrl.searchParams.get("limit")).toBe("1");
    expect(options?.signal).toBe(controller.signal);
  });

  it("returns only the place when no region is present", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ features: [{ text: "Portland" }] }));

    await expect(reverseGeocode(45.5152, -122.6784)).resolves.toBe("Portland");
  });

  it("returns null when the response has no usable place", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ features: [] }));

    await expect(reverseGeocode(45.5152, -122.6784)).resolves.toBeNull();
  });

  it("throws when no access token is configured", async () => {
    vi.stubEnv("VITE_MAPBOX_ACCESS_TOKEN", "");

    await expect(reverseGeocode(45.5152, -122.6784)).rejects.toThrow(
      "Mapbox access token is not configured.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws when the request fails", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    await expect(reverseGeocode(45.5152, -122.6784)).rejects.toThrow(
      "Reverse geocoding failed with status 401.",
    );
  });

  it("throws when the response is malformed", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ places: [] }));

    await expect(reverseGeocode(45.5152, -122.6784)).rejects.toThrow(
      "Reverse geocoding returned an invalid response.",
    );
  });
});
