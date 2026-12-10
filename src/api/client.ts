import { fetchWeatherApi } from "openmeteo";
import { createOpenMeteoParamsBuilder, OpenMeteoParamsBuilder } from "./openmeteo/OpenMeteoParamsBuilder";
import type OpenMeteoParams from "../types/openmeteo/OpenMeteoParams";
import WeatherData from "./openmeteo/WeatherData";

const OPENMETEO_BASE_URL = import.meta.env.VITE_OPENMETEO_API_URL;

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
 * Fetches weather data for the given coordinates, defaulting to daily mean
 * 2-meter temperature. The optional callback can customize the parameter
 * builder before the request is made.
 */
export async function getWeatherBasic(
    latitude: number,
    longitude: number,
    config?: (builder: OpenMeteoParamsBuilder) => void
) {
    const builder = createOpenMeteoParamsBuilder()
        .setDaily(["temperature_2m_mean"]);
    
    config?.(builder);
    return await getWeather(latitude, longitude, builder);
}