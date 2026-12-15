import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { createOpenMeteoParamsBuilder } from "../api/openmeteo/OpenMeteoParamsBuilder";
import { getWeather } from "../api/client";
import type WeatherData from "../api/openmeteo/WeatherData";

interface PopupWeatherState {
  key: string;
  status: "loading" | "loaded" | "error";
  weather: WeatherData | null;
}

function normalizeDirection(data: WeatherData): string {
  const degrees = data.current("wind_direction_10m")?.value;
  if (degrees == null || !Number.isFinite(degrees)) return "—";

  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = ((Math.round(degrees / 45) % directions.length) + directions.length) % directions.length;
  return directions[index];
}

function formatMetric(
  value: number | undefined,
  decimals: number,
  suffix: string
): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(decimals)}${suffix}`;
}

export default function WeatherPopUp({
  coordinates,
}: {
  coordinates: [number, number];
}) {
  const [latitude, longitude] = coordinates;
  const coordKey = `${latitude},${longitude}`;

  const [popupState, setPopupState] = useState<PopupWeatherState>({
    key: coordKey,
    status: "loading",
    weather: null,
  });

  // Derive loading state immediately whenever coordinates change.
  const currentState: PopupWeatherState =
    popupState.key === coordKey
      ? popupState
      : { key: coordKey, status: "loading", weather: null };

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
          paramsBuilder
        );

        if (!controller.signal.aborted) {
          setPopupState({
            key: coordKey,
            status: "loaded",
            weather: weatherData,
          });
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error("Could not fetch current weather", err);
          setPopupState({
            key: coordKey,
            status: "error",
            weather: null,
          });
        }
      }
    }

    fetchWeather();
    return () => controller.abort();
  }, [latitude, longitude, coordKey]);

  const weather = currentState.weather;
  const weatherCode = weather?.current("weather_code")?.value;

  const metrics = weather
    ? [
        {
          label: "Rain Probability",
          value: formatMetric(
            weather.current("precipitation_probability")?.value,
            0,
            "%"
          ),
        },
        {
          label: "Wind Speed",
          value: formatMetric(
            weather.current("wind_speed_10m")?.value,
            1,
            " m/s"
          ),
        },
        {
          label: "Wind Direction",
          value: normalizeDirection(weather),
        },
      ]
    : [];

  return (
    <Paper
      elevation={3}
      sx={{
        p: 1.5,
        minWidth: 210,
        border: 1,
        borderColor: "divider",
      }}
    >
      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
        Current Weather
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
        {latitude.toFixed(4)}, {longitude.toFixed(4)}
      </Typography>

      {currentState.status === "error" && (
        <Alert severity="error" role="alert" sx={{ py: 0.25 }}>
          Error fetching weather data
        </Alert>
      )}

      {currentState.status === "loading" && (
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", py: 0.5 }} role="status">
          <CircularProgress size={16} />
          <Typography variant="body2" color="text.secondary">
            Loading weather data...
          </Typography>
        </Stack>
      )}

      {currentState.status === "loaded" && weather && (
        <Stack spacing={1}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            {weatherCode != null && (
              <Box
                component="img"
                src={`/resources/weather/${weatherCode}.svg`}
                alt="Weather icon"
                sx={{ width: 44, height: 44, flexShrink: 0 }}
              />
            )}
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              {formatMetric(weather.current("temperature_2m")?.value, 1, "°C")}
            </Typography>
          </Stack>

          <Divider />

          <Stack spacing={0.5}>
            {metrics.map((metric) => (
              <Box
                key={metric.label}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 2,
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  {metric.label}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {metric.value}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Stack>
      )}
    </Paper>
  );
}