// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import WeatherPopUp from "../src/components/WeatherPopUp";
import { getWeatherPopup } from "../src/api/client";
import {
  createOpenMeteoParamsBuilder,
  type OpenMeteoParamsBuilder,
} from "../src/api/openmeteo/OpenMeteoParamsBuilder";
import type WeatherData from "../src/api/openmeteo/WeatherData";
import { getDefaultRange } from "../src/providers/dateUtils";
import { renderWithProviders } from "./helpers/renderWithProviders";

vi.mock("../src/api/client", () => ({
  getWeatherPopup: vi.fn(),
}));
vi.mock("../src/api/openmeteo/mapboxGeocoding", () => ({
  reverseGeocode: vi.fn(async () => null),
}));

const getWeatherPopupMock = vi.mocked(getWeatherPopup);

function fakeCurrent(values: Record<string, number>): WeatherData {
  return {
    current: (key: string) => (key in values ? { value: values[key] } : null),
  } as unknown as WeatherData;
}

const sunnyValues = {
  weather_code: 1,
  temperature_2m: 21.46,
  precipitation_probability: 40,
  wind_speed_10m: 3.21,
  wind_direction_10m: 180,
};

beforeEach(() => {
  window.localStorage.clear();
  getWeatherPopupMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("WeatherPopUp", () => {
  it("shows a loading message, then the current weather at the point", async () => {
    getWeatherPopupMock.mockResolvedValue(fakeCurrent(sunnyValues));
    renderWithProviders(<WeatherPopUp coordinates={[42.3581, -71.0636]} />);

    expect(screen.getByText("Loading weather data...")).toBeTruthy();
    expect(screen.getByText("42.3581, -71.0636")).toBeTruthy();

    expect(await screen.findByText("21.5°C")).toBeTruthy();
    expect(screen.getByText("40%")).toBeTruthy();
    expect(screen.getByText("3.2 m/s")).toBeTruthy();
    expect(screen.getByText("S")).toBeTruthy();
    expect(screen.getByRole("img", { name: "Weather icon" }).getAttribute("src")).toBe(
      "/resources/weather/1.svg",
    );
    expect(getWeatherPopupMock).toHaveBeenCalledWith(42.3581, -71.0636, expect.any(Function));
  });

  it("names the wind direction from its angle", async () => {
    getWeatherPopupMock.mockResolvedValue(
      fakeCurrent({ ...sunnyValues, wind_direction_10m: 350 }),
    );
    renderWithProviders(<WeatherPopUp coordinates={[0, 0]} />);

    expect(await screen.findByText("N")).toBeTruthy();
  });

  it("shows a dash for values the API didn't return", async () => {
    getWeatherPopupMock.mockResolvedValue(fakeCurrent({ temperature_2m: 10 }));
    renderWithProviders(<WeatherPopUp coordinates={[0, 0]} />);

    await screen.findByText("10.0°C");
    expect(screen.getAllByText("—")).toHaveLength(3);
    expect(screen.queryByRole("img", { name: "Weather icon" })).toBeNull();
  });

  it("asks for the user's chosen units", async () => {
    window.localStorage.setItem(
      "weatherapp.options",
      JSON.stringify({
        ...getDefaultRange(),
        temperatureUnit: "fahrenheit",
        windSpeedUnit: "kn",
        useDefaultRange: true,
      }),
    );
    getWeatherPopupMock.mockResolvedValue(fakeCurrent(sunnyValues));
    renderWithProviders(<WeatherPopUp coordinates={[0, 0]} />);

    expect(await screen.findByText("21.5°F")).toBeTruthy();
    expect(screen.getByText("3.2 kn")).toBeTruthy();

    const configure = getWeatherPopupMock.mock.calls[0][2] as (
      builder: OpenMeteoParamsBuilder,
    ) => void;
    const builder = createOpenMeteoParamsBuilder().setCurrent(["temperature_2m"]);
    configure(builder);
    expect(builder.build(0, 0)).toMatchObject({
      temperature_unit: "fahrenheit",
      wind_speed_unit: "kn",
    });
  });

  it("shows an error when the weather can't be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getWeatherPopupMock.mockRejectedValue(new Error("Network error"));
    renderWithProviders(<WeatherPopUp coordinates={[0, 0]} />);

    expect(await screen.findByText("Error fetching weather data")).toBeTruthy();
    expect(screen.queryByText("Loading weather data...")).toBeNull();
    vi.restoreAllMocks();
  });
});
