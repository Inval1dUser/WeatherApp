import { fetchWeatherApi } from "openmeteo";
import { createOpenMeteoParamsBuilder } from "./openmeteo/OpenMeteoParamsBuilder";

const OPENMETEO_BASE_URL = import.meta.env.VITE_OPENMETEO_API_URL;

export const OPMBuilder = createOpenMeteoParamsBuilder();

export async function getWeatherBasic(latitude: number, longitude: number, reset = true) {
    if (reset) {
        OPMBuilder.reset();
    }

    OPMBuilder
        .setLat(latitude)
        .setLong(longitude)
        .setDaily(["temperature_2m_mean"])

    return (await fetchWeatherApi(OPENMETEO_BASE_URL, OPMBuilder.build()))[0];
}