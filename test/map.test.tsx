// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import Map from "../src/map/Map";
import { getWeatherPopup } from "../src/api/client";
import type WeatherData from "../src/api/openmeteo/WeatherData";
import { readState, renderWithProviders, StateProbe } from "./helpers/renderWithProviders";

// A stand-in for Mapbox GL, which needs WebGL. It records what Map.tsx asks of it
// and lets a test fire map events such as "load" and "click".
const mapbox = vi.hoisted(() => {
  type Handler = (event?: unknown) => void;

  class FakeMap {
    options: Record<string, unknown>;
    handlers: Record<string, Handler> = {};
    easeTo = vi.fn();
    addSource = vi.fn();
    addLayer = vi.fn();
    removeLayer = vi.fn();
    setLayoutProperty = vi.fn();
    setPaintProperty = vi.fn();
    resize = vi.fn();
    remove = vi.fn();

    constructor(options: Record<string, unknown>) {
      this.options = options;
      mapbox.instances.push(this);
    }

    on(event: string, handler: Handler) {
      this.handlers[event] = handler;
    }

    fire(event: string, payload?: unknown) {
      this.handlers[event]?.(payload);
    }
  }

  class FakePopup {
    content: HTMLElement | null = null;
    open = false;

    setLngLat() {
      return this;
    }

    setDOMContent(content: HTMLElement) {
      this.content = content;
      return this;
    }

    addTo() {
      this.open = true;
      document.body.append(this.content!);
      return this;
    }

    isOpen() {
      return this.open;
    }

    remove() {
      this.open = false;
      this.content?.remove();
      return this;
    }
  }

  return { FakeMap, FakePopup, instances: [] as InstanceType<typeof FakeMap>[] };
});

const layerAdapter = vi.hoisted(() => ({
  addProtocol: vi.fn(),
  createRasterSource: vi.fn((url: string) => ({ type: "raster", url })),
  windSource: { remove: vi.fn() },
  addVectorSource: vi.fn(),
}));

vi.mock("mapbox-gl/esm", () => ({ Map: mapbox.FakeMap, Popup: mapbox.FakePopup }));
vi.mock("@openmeteo/weather-map-layer", () => ({
  addMapboxProtocolSupport: () => layerAdapter,
}));
vi.mock("../src/api/client", () => ({
  getWeatherLayer: (layer: string) => ({
    protocol: vi.fn(),
    url: `https://example.test/latest.json?variable=${layer}`,
  }),
  getWeatherPopup: vi.fn(),
}));
vi.mock("../src/api/openmeteo/mapboxGeocoding", () => ({
  reverseGeocode: vi.fn(async () => null),
}));

const getWeatherPopupMock = vi.mocked(getWeatherPopup);

function renderMap() {
  const result = renderWithProviders(
    <>
      <Map />
      <StateProbe />
    </>,
  );
  return { ...result, map: mapbox.instances.at(-1)! };
}

function currentLocation() {
  return readState(screen.getByTestId("state")).location;
}

function clickMap(map: InstanceType<typeof mapbox.FakeMap>, lat: number, lng: number) {
  act(() => map.fire("click", { lngLat: { lat, lng } }));
}

beforeEach(() => {
  window.localStorage.clear();
  mapbox.instances.length = 0;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  layerAdapter.addVectorSource.mockReset().mockReturnValue(layerAdapter.windSource);
  layerAdapter.windSource.remove.mockReset();
  getWeatherPopupMock.mockReset().mockResolvedValue({
    current: (key: string) =>
      ({ temperature_2m: { value: 12.3 } })[key as "temperature_2m"] ?? null,
  } as unknown as WeatherData);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Map", () => {
  it("opens centered on the saved location", () => {
    window.localStorage.setItem(
      "weatherapp.lastLocation",
      JSON.stringify({ lat: 45.5, lon: -122.7, name: "Portland, Oregon" }),
    );

    const { map } = renderMap();

    expect(map.options.center).toEqual([-122.7, 45.5]);
    expect(map.options.zoom).toBe(9);
  });

  it("shows the current weather where the user clicks and moves there", async () => {
    const { map } = renderMap();

    clickMap(map, 10.5, 20.25);

    expect(currentLocation()).toMatchObject({ lat: 10.5, lon: 20.25 });
    expect(screen.getByText("10.5000, 20.2500")).toBeTruthy();
    expect(await screen.findByText("12.3°C")).toBeTruthy();
    expect(getWeatherPopupMock).toHaveBeenCalledWith(10.5, 20.25, expect.any(Function));
    expect(map.easeTo).toHaveBeenLastCalledWith({ center: [20.25, 10.5], duration: 600 });
  });

  it("closes the weather popup on the next click", async () => {
    const { map } = renderMap();
    clickMap(map, 10, 20);
    await screen.findByText("12.3°C");

    clickMap(map, 30, 40);

    expect(screen.queryByText("Current Weather")).toBeNull();
    // Closing the popup doesn't move the location.
    expect(currentLocation()).toMatchObject({ lat: 10, lon: 20 });
  });

  it("adds the weather layers hidden, then shows one when it is switched on", () => {
    const { map } = renderMap();
    act(() => map.fire("load"));

    const layerIds = map.addLayer.mock.calls.map(([layer]) => layer.id);
    expect(layerIds).toEqual(["temperature-layer", "cloud-layer", "precipitation-layer"]);
    expect(map.addLayer.mock.calls[0][0].layout).toEqual({ visibility: "none" });

    fireEvent.click(screen.getByRole("button", { name: "Radar" }));
    fireEvent.click(screen.getByLabelText("Temperature Off"));

    expect(map.setLayoutProperty).toHaveBeenLastCalledWith(
      "temperature-layer",
      "visibility",
      "visible",
    );
  });

  it("changes a layer's opacity from its slider", () => {
    const { map } = renderMap();
    act(() => map.fire("load"));
    fireEvent.click(screen.getByRole("button", { name: "Radar" }));
    fireEvent.click(screen.getByLabelText("Cloud Off"));

    fireEvent.keyDown(screen.getByRole("slider", { name: "Cloud layer opacity" }), {
      key: "ArrowRight",
    });

    expect(map.setPaintProperty).toHaveBeenLastCalledWith("cloud-layer", "raster-opacity", 0.61);
  });

  it("adds the wind arrows only while the wind layer is on", () => {
    const { map } = renderMap();
    act(() => map.fire("load"));
    fireEvent.click(screen.getByRole("button", { name: "Radar" }));

    fireEvent.click(screen.getByLabelText("Wind (10 m) Off"));
    expect(layerAdapter.addVectorSource).toHaveBeenCalledOnce();
    expect(map.addLayer).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "wind-layer", source: "wind-source" }),
    );

    fireEvent.click(screen.getByLabelText("Wind (10 m) On"));
    expect(map.removeLayer).toHaveBeenCalledWith("wind-layer");
    expect(layerAdapter.windSource.remove).toHaveBeenCalledOnce();
  });

  it("removes the map when the page closes", () => {
    const { map, unmount } = renderMap();

    unmount();

    expect(map.remove).toHaveBeenCalledOnce();
  });
});
