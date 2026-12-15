import { fetchWeatherApi } from "openmeteo";
import { createOpenMeteoParamsBuilder, OpenMeteoParamsBuilder } from "./openmeteo/OpenMeteoParamsBuilder";
import type OpenMeteoParams from "../types/openmeteo/OpenMeteoParams";
import WeatherData from "./openmeteo/WeatherData";
import type { LayerVariable } from "../types/openmeteo/layerTypes";
import { omProtocol } from "@openmeteo/weather-map-layer";

const OPENMETEO_BASE_URL = import.meta.env.VITE_OPENMETEO_API_URL;
const OPENMETEO_BUCKET_URL = import.meta.env.VITE_OPENMETEO_BUCKET_URL;

/**
 * Resolves a city or place name to its first matching latitude and longitude.
 * @throws {Error} If the lookup fails, finds no match, or returns invalid coordinates.
 */
export async function searchLocation(query: string) {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", query);
    url.searchParams.set("count", "1");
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

    const result: unknown = data.results[0];
    if (
        typeof result !== "object" ||
        result === null ||
        !("latitude" in result) ||
        !("longitude" in result) ||
        typeof result.latitude !== "number" ||
        typeof result.longitude !== "number" ||
        !Number.isFinite(result.latitude) ||
        !Number.isFinite(result.longitude) ||
        result.latitude < -90 ||
        result.latitude > 90 ||
        result.longitude < -180 ||
        result.longitude > 180
    ) {
        throw new Error("Location search returned invalid coordinates.");
    }

    return { lat: result.latitude, lon: result.longitude };
}

/**
 * Fetches weather data using the supplied parameters or parameter builder.
 *
 * When a builder is supplied, its `build` method is called with the coordinates
 * before the request is made.
 *
 * @returns `WeatherData` object parsed from the API response.
 */
export async function getWeather(
    latitude: number,
    longitude: number,
    config: OpenMeteoParams | OpenMeteoParamsBuilder
) {
    const params = "build" in config ? config.build(latitude, longitude) : config;
    const response = (await fetchWeatherApi(OPENMETEO_BASE_URL, params))[0];
    return new WeatherData(params, response);
}

/**
 * Fetches popup weather data for the given coordinates. By default, the request
 * includes current weather code, 2-meter temperature, precipitation probability,
 * 10-meter wind speed and direction, with wind speed expressed in meters per second.
 * The optional callback can customize the parameter builder before the request is made.
 */
export async function getWeatherPopup(
    latitude: number,
    longitude: number,
    config?: (builder: OpenMeteoParamsBuilder) => void
) {
    const builder = createOpenMeteoParamsBuilder()
        .setCurrent(
            [
                "weather_code",
                "temperature_2m",
                "precipitation_probability",
                "wind_speed_10m",
                "wind_direction_10m"
            ]
        ).set("wind_speed_unit", "ms");
    
    config?.(builder);
    return await getWeather(latitude, longitude, builder);
}

/**
 * Creates a weather map layer source.
 * @param layer The weather variable to request.
 * @returns The map protocol and URL for the requested layer.
 */
export function getWeatherLayer(layer: LayerVariable) {
    const url = `${OPENMETEO_BUCKET_URL}?variable=${layer}`;
    return {protocol: omProtocol, url};
}