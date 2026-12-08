import { fetchWeatherApi } from "openmeteo";
import { createOpenMeteoParamsBuilder } from "./openmeteo/OpenMeteoParamsBuilder";

const OPENMETEO_BASE_URL = import.meta.env.VITE_OPENMETEO_API_URL;

export const OMBuilder = createOpenMeteoParamsBuilder();

/**
 * Fetches weather data using the parameters currently configured on `OMBuilder`.
 *
 * Configure the builder before calling this function to ensure the builder contains the desired request parameters.
 *
 * @returns The first weather response returned by the Open-Meteo API.
 */
export async function getWeather() {
    return (await fetchWeatherApi(OPENMETEO_BASE_URL, OMBuilder.build()))[0];
}

/**
 * High-level getter for weather data.
 * 
 * By default, it resets `OMBuilder` before configuring the lat, long, and setting daily to the t2m mean.
 * 
 * The reset behavior can be disabled to allow custom parameters to be set and used.
 */
export async function getWeatherBasic(latitude: number, longitude: number, reset = true) {
    if (reset) {
        OMBuilder.reset();
    }

    OMBuilder
        .setLat(latitude)
        .setLong(longitude)
        .setDaily(["temperature_2m_mean"])
    
    return await getWeather();
}