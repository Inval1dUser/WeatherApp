// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import WeatherTables from "../src/components/WeatherTables";
import { getWeather } from "../src/api/client";
import type { OpenMeteoParamsBuilder } from "../src/api/openmeteo/OpenMeteoParamsBuilder";
import type WeatherData from "../src/api/openmeteo/WeatherData";
import { getDefaultRange } from "../src/providers/dateUtils";
import { renderWithProviders } from "./helpers/renderWithProviders";

vi.mock("../src/api/client", () => ({
  getWeather: vi.fn(),
}));
vi.mock("../src/api/openmeteo/mapboxGeocoding", () => ({
  reverseGeocode: vi.fn(async () => null),
}));

const getWeatherMock = vi.mocked(getWeather);

function localMidnight(dayOffset = 0) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + dayOffset);
  return date;
}

// 24 hours of today and 7 days, with values that show which row they belong to.
function fakeWeather(): WeatherData {
  const hours = Array.from({ length: 24 }, (_, i) => {
    const time = localMidnight();
    time.setHours(i);
    return time;
  });
  const days = Array.from({ length: 7 }, (_, i) => localMidnight(i));
  const series = (times: Date[], base: number) => ({
    time: times,
    value: new Float32Array(times.map((_, i) => base + i)),
  });

  return {
    hourly: (key: string) =>
      series(hours, { temperature_2m: 0, precipitation_probability: 10, relative_humidity_2m: 50, wind_speed_10m: 3 }[key] ?? 0),
    daily: (key: string) =>
      series(days, { temperature_2m_mean: 20, precipitation_probability_max: 30, relative_humidity_2m_mean: 60, wind_speed_10m_max: 5 }[key] ?? 0),
  } as unknown as WeatherData;
}

function hourlyRows() {
  const table = screen.getByRole("table");
  return within(table).getAllByRole("row").filter((row) => row.closest("tbody"));
}

function requestParams() {
  const [lat, lon, builder] = getWeatherMock.mock.calls[0];
  return (builder as OpenMeteoParamsBuilder).build(lat, lon);
}

beforeEach(() => {
  window.localStorage.clear();
  getWeatherMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("WeatherTables", () => {
  it("shows a loading message, then the hourly table and daily cards", async () => {
    getWeatherMock.mockResolvedValue(fakeWeather());
    renderWithProviders(<WeatherTables />);

    expect(screen.getByText("Loading weather data...")).toBeTruthy();

    expect(await screen.findByRole("heading", { name: "7-Day Forecast" })).toBeTruthy();
    expect(screen.queryByText("Loading weather data...")).toBeNull();

    // Six rows a page by default; the first row is midnight.
    const rows = hourlyRows();
    expect(rows).toHaveLength(6);
    expect(within(rows[0]).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(
      ["0.00", "10%", "50%", "3.00"],
    );

    expect(screen.getByText("20.0°C")).toBeTruthy();
    expect(screen.getByText("26.0°C")).toBeTruthy();
  });

  it("requests the saved location, date range and units", async () => {
    window.localStorage.setItem(
      "weatherapp.lastLocation",
      JSON.stringify({ lat: 45.5, lon: -122.7, name: "Portland, Oregon" }),
    );
    window.localStorage.setItem(
      "weatherapp.options",
      JSON.stringify({
        ...getDefaultRange(),
        temperatureUnit: "fahrenheit",
        windSpeedUnit: "mph",
        useDefaultRange: true,
      }),
    );
    getWeatherMock.mockResolvedValue(fakeWeather());
    renderWithProviders(<WeatherTables />);

    await screen.findByRole("heading", { name: "7-Day Forecast" });

    expect(requestParams()).toMatchObject({
      latitude: 45.5,
      longitude: -122.7,
      temperature_unit: "fahrenheit",
      wind_speed_unit: "mph",
      ...Object.fromEntries(
        Object.entries(getDefaultRange()).map(([key, value]) => [
          key === "startDate" ? "start_date" : "end_date",
          value,
        ]),
      ),
    });
    expect(screen.getByRole("columnheader", { name: /Temperature.*°F/ })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: /Wind.*mph/ })).toBeTruthy();
    expect(screen.getByText("20.0°F")).toBeTruthy();
  });

  it("shows an error when the forecast can't be loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getWeatherMock.mockRejectedValue(new Error("Network error"));
    renderWithProviders(<WeatherTables />);

    expect(
      await screen.findByText("Could not load weather for this location and date range."),
    ).toBeTruthy();
    expect(screen.queryByText("Loading weather data...")).toBeNull();
    vi.restoreAllMocks();
  });

  it("pages through the hourly rows", async () => {
    getWeatherMock.mockResolvedValue(fakeWeather());
    renderWithProviders(<WeatherTables />);
    await screen.findByRole("heading", { name: "7-Day Forecast" });

    fireEvent.click(screen.getByRole("button", { name: "next page" }));
    expect(within(hourlyRows()[0]).getAllByRole("cell")[0].textContent).toBe("6.00");

    fireEvent.click(screen.getByRole("button", { name: "last page" }));
    expect(within(hourlyRows()[0]).getAllByRole("cell")[0].textContent).toBe("18.00");

    fireEvent.change(screen.getByLabelText("rows per page"), {
      target: { value: "-1" },
    });
    expect(hourlyRows()).toHaveLength(24);
  });
});
