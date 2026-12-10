import { useEffect, useState } from "react";
import { createOpenMeteoParamsBuilder } from "../api/openmeteo/OpenMeteoParamsBuilder";
import { getWeather } from "../api/client";
import type WeatherData from "../api/openmeteo/WeatherData";

export default function WeatherPopUp({
  coordinates,
}: {
  coordinates: [number, number];
}) {
  const [latitude, longitude] = coordinates;
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState(false); // should probably check all values for null
  useEffect(() => {
    async function fetchWeather() {
      const paramsBuilder = createOpenMeteoParamsBuilder();

      paramsBuilder.setCurrent(
        [
          "weather_code",
          "temperature_2m",
          "precipitation_probability",
          "wind_speed_10m",
          "wind_direction_10m"
        ]
      ).set("wind_speed_unit", "ms");

      const weatherData = await getWeather(latitude, longitude, paramsBuilder);

      setWeather(weatherData);
    }

    fetchWeather();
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
      Weather Pop Up at {coordinates[0]}, {coordinates[1]}
      {error && <div>Error fetching weather data</div>}
      {!error && !weather && <div>Loading weather data...</div>}
      {!error && weather && (
        <div>
          <img
            src={`/resources/weather/${weather.current("weather_code")?.value}.svg`}
            alt="Weather Icon"
          />
          <div>Temperature: {weather.current("temperature_2m")?.value}°C</div>
          <div>Rain Probability: {weather.current("precipitation_probability")?.value}%</div>
          <div>Wind Speed: {weather.current("wind_speed_10m")?.value} m/s</div>
          <div>Wind Direction: {weather.current("wind_direction_10m")?.value}°</div>
        </div>
      )}
    </div>
  );
}
