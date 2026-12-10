import { useEffect, useState } from "react";

type CurrentWeather = {
  weather_code: number;
  temperature_2m: number;
  precipitation_probability: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
};

export default function WeatherPopUp({
  coordinates,
}: {
  coordinates: [number, number];
}) {
  const [latitude, longitude] = coordinates;
  const [weather, setWeather] = useState<CurrentWeather | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    // Fetch weather data based on latitude and longitude
    const controller = new AbortController();

    async function fetchWeather() {
      try {
        const url = new URL(import.meta.env.VITE_OPENMETEO_API_URL);
        url.search = new URLSearchParams({
          latitude: latitude.toString(),
          longitude: longitude.toString(),
          current:
            "weather_code,temperature_2m,precipitation_probability,wind_speed_10m,wind_direction_10m",
          wind_speed_unit: "ms",
        }).toString();

        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok)
          throw new Error(`OpenMeteo returned ${response.status}`);

        const data = await response.json();
        const current: CurrentWeather = data.current;

        if (!controller.signal.aborted) setWeather(current);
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
      Weather Pop Up at {coordinates[0]}, {coordinates[1]}
      {error && <div>Error fetching weather data</div>}
      {!error && !weather && <div>Loading weather data...</div>}
      {!error && weather && (
        <div>
          <img
            src={`/resources/weather/${weather.weather_code}.svg`}
            alt="Weather Icon"
          />
          <div>Temperature: {weather.temperature_2m}°C</div>
          <div>Rain Probability: {weather.precipitation_probability}%</div>
          <div>Wind Speed: {weather.wind_speed_10m} m/s</div>
          <div>Wind Direction: {weather.wind_direction_10m}°</div>
        </div>
      )}
    </div>
  );
}
