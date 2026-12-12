import { fetchWeatherApi } from "openmeteo";
import { createOpenMeteoParamsBuilder, OpenMeteoParamsBuilder } from "./openmeteo/OpenMeteoParamsBuilder";
import type OpenMeteoParams from "../types/openmeteo/OpenMeteoParams";
import WeatherData from "./openmeteo/WeatherData";
import type { LayerVariable } from "../types/openmeteo/layerTypes";
import { omProtocol } from "@openmeteo/weather-map-layer";

const OPENMETEO_BASE_URL = import.meta.env.VITE_OPENMETEO_API_URL;
const OPENMETEO_BUCKET_URL = import.meta.env.VITE_OPENMETEO_BUCKET_URL;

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