import { fetchWeatherApi } from "openmeteo";

export type WeatherApiResponse = Awaited<ReturnType<typeof fetchWeatherApi>>[number];
export type VariablesWithTime = Exclude<ReturnType<WeatherApiResponse["hourly"]>, null>;
export type VariableWithValue = Exclude<ReturnType<VariablesWithTime["variables"]>, null>;