import { useEffect, useState } from "react";

import { createOpenMeteoParamsBuilder } from "../api/openmeteo/OpenMeteoParamsBuilder";
import { getWeather } from "../api/client";
import type WeatherData from "../api/openmeteo/WeatherData";

function normalizeDirection(data: WeatherData) {
  const normalized = data.current("wind_direction_10m")?.value ?? 0;
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(normalized / 45) % directions.length;
  return directions[index];
}

export default function WeatherPopUp({
  coordinates,
}: {
  coordinates: [number, number];
}) {
  const [latitude, longitude] = coordinates;
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState(false); // should probably check all values for null
  useEffect(() => {
    const controller = new AbortController();

    async function fetchWeather() {
      try {
        const paramsBuilder = createOpenMeteoParamsBuilder()
          .setCurrent([
            "weather_code",
            "temperature_2m",
            "precipitation_probability",
            "wind_speed_10m",
            "wind_direction_10m",
          ])
          .set("wind_speed_unit", "ms");

        const weatherData = await getWeather(
          latitude,
          longitude,
          paramsBuilder,
        );
        if (!controller.signal.aborted) setWeather(weatherData);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Could not fetch current weather", error);
          setError(true);
        }
      }
    }

    fetchWeather();
    return () => controller.abort();
  }, [latitude, longitude]);

  return (
    <div
      style={{
        backgroundColor: "white",
        padding: "8px",
        borderRadius: "4px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
      }}
    >
      Weather Pop Up at {latitude.toFixed(4)}, {longitude.toFixed(4)}
      {error && <div>Error fetching weather data</div>}
      {!error && !weather && <div>Loading weather data...</div>}
      {!error && weather && (
        <div>
          <img
            src={`/resources/weather/${weather.current("weather_code")?.value}.svg`}
            alt="Weather Icon"
          />
          <div>
            Temperature:{" "}
            {weather.current("temperature_2m")?.value.toFixed(1) + "°C"}
          </div>
          <div>
            Rain Probability:
            {" " +
              weather.current("precipitation_probability")?.value.toFixed(0) +
              "%"}
          </div>
          <div>
            Wind Speed:
            {" " + weather.current("wind_speed_10m")?.value.toFixed(1) + " m/s"}
          </div>
          <div>
            Wind Direction:
            {" " + normalizeDirection(weather)}
          </div>
        </div>
      )}
    </div>
  );
}
