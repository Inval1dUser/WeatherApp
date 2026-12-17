import { describe, expect, it } from "vitest";
import WeatherData from "../src/api/openmeteo/WeatherData";
import type { WeatherApiResponse } from "../src/types/openmeteo/responseTypes";

const location = { latitude: 40, longitude: -74, timezone: "UTC" };
const start = 1_767_225_600n; // 2026-01-01 00:00 UTC
const midnight = new Date("2026-01-01T00:00:00Z");

// Open-Meteo returns each variable by its position in the request.
function mockSeries(interval: number, columns: (readonly [number, number])[]) {
    return {
        time: () => start,
        timeEnd: () => start + BigInt(interval * 2),
        interval: () => interval,
        variables: (index: number) => ({
            valuesArray: () => new Float32Array(columns[index]),
        }),
    };
}

describe("WeatherData for the map popup", () => {
    // Match the current fields requested by getWeatherPopup in client.ts.
    const current = [
        ["weather_code", 61],
        ["temperature_2m", -2],
        ["precipitation_probability", 0],
        ["wind_speed_10m", 5.5],
        ["wind_direction_10m", 180],
    ] as const;

    const response = {
        current: () => ({
            time: () => start,
            timeEnd: () => start + 900n,
            interval: () => 900,
            variables: (index: number) => ({ value: () => current[index][1] }),
        }),
        hourly: () => null,
        daily: () => null,
        minutely15: () => null,
    } as unknown as WeatherApiResponse;

    const weather = new WeatherData({
        ...location,
        current: current.map(([field]) => field),
    }, response);

    it.each(current)("current %s returns a single reading", (field, value) => {
        expect(weather.current(field)).toStrictEqual({ time: [midnight], value });
    });

    it("returns null for current wind when only the weather code was requested", () => {
        const partial = new WeatherData({ ...location, current: ["weather_code"] }, response);
        expect(partial.current("wind_speed_10m")).toBeNull();
    });

    it("returns null for forecasts omitted from the popup request", () => {
        expect(weather.hourly("temperature_2m")).toBeNull();
        expect(weather.daily("temperature_2m_mean")).toBeNull();
    });
});

describe("WeatherData for the forecast tables", () => {
    // Match the two variable lists in WeatherTables.tsx.
    const hourly = [
        ["temperature_2m", [21, 23]],
        ["precipitation_probability", [0, 40]],
        ["relative_humidity_2m", [64, 63]],
        ["wind_speed_10m", [6, 7]],
    ] as const;

    const daily = [
        ["temperature_2m_mean", [6, 8.5]],
        ["precipitation_probability_max", [10, 90]],
        ["relative_humidity_2m_mean", [62, 75]],
        ["wind_speed_10m_max", [12, 15]],
    ] as const;

    const response = {
        current: () => null,
        hourly: () => mockSeries(3600, hourly.map(([, values]) => values)),
        daily: () => mockSeries(86400, daily.map(([, values]) => values)),
        minutely15: () => null,
    } as unknown as WeatherApiResponse;

    const weather = new WeatherData({
        ...location,
        hourly: hourly.map(([field]) => field),
        daily: daily.map(([field]) => field),
    }, response);

    it.each(hourly)("hourly %s pairs readings with the correct hours", (field, values) => {
        expect(weather.hourly(field)).toStrictEqual({
            time: [midnight, new Date("2026-01-01T01:00:00Z")],
            value: new Float32Array(values),
        });
    });

    it.each(daily)("daily %s pairs readings with the correct days", (field, values) => {
        expect(weather.daily(field)).toStrictEqual({
            time: [midnight, new Date("2026-01-02T00:00:00Z")],
            value: new Float32Array(values),
        });
    });

    it("returns null for wind when only forecast temperatures were requested", () => {
        const partial = new WeatherData({
            ...location,
            hourly: ["temperature_2m"],
            daily: ["temperature_2m_mean"],
        }, response);
        expect(partial.hourly("wind_speed_10m")).toBeNull();
        expect(partial.daily("wind_speed_10m_max")).toBeNull();
    });

    it("returns null for current weather omitted from the table request", () => {
        expect(weather.current("temperature_2m")).toBeNull();
    });
});
