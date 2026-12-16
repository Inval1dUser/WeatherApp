import {
  Alert,
  Box,
  Card,
  CardContent,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from "@mui/material";
import { getWeather } from "../api/client";
import { createOpenMeteoParamsBuilder } from "../api/openmeteo/OpenMeteoParamsBuilder";
import type {
  DailyVariable,
  HourlyVariable,
  ISODateString,
} from "../types/openmeteo/paramTypes";
import { useEffect, useMemo, useState } from "react";
import { useLocation, type Location } from "../providers/LocationContext";
import {
  temperatureLabels,
  useOptions,
  windSpeedLabels,
  type Options,
} from "../providers/OptionContext";
import FirstPageIcon from "@mui/icons-material/FirstPage";
import KeyboardArrowLeft from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRight from "@mui/icons-material/KeyboardArrowRight";
import LastPageIcon from "@mui/icons-material/LastPage";
import type WeatherData from "../api/openmeteo/WeatherData";
import { getLocalISODate } from "../providers/dateUtils";

interface Row {
  t: Date;
  t2mv: number | undefined;
  ppmv: number | undefined;
  rh2mv: number | undefined;
  ws10mv: number | undefined;
}

function formatValue(value: number | undefined, digits: number, unit = "") {
  return value !== undefined && Number.isFinite(value)
    ? value.toFixed(digits) + unit
    : "—";
}

interface WeatherTableState {
  location: Location;
  options: Options;
  status: "loading" | "loaded" | "error";
  dailyRows: Row[];
  hourlyRows: Row[];
  error?: string;
}

function hasSameCoordinates(first: Location, second: Location) {
  return first.lat === second.lat && first.lon === second.lon;
}

interface TablePaginationActionsProps {
  count: number;
  page: number;
  rowsPerPage: number;
  onPageChange: (
    event: React.MouseEvent<HTMLButtonElement>,
    newPage: number,
  ) => void;
}

const daily: DailyVariable[] = [
  "temperature_2m_mean",
  "precipitation_probability_max",
  "relative_humidity_2m_mean",
  "wind_speed_10m_max",
];

const hourly: HourlyVariable[] = [
  "temperature_2m",
  "precipitation_probability",
  "relative_humidity_2m",
  "wind_speed_10m",
];

async function getWeatherData(loc: Location, options: Options) {
  const builder = createOpenMeteoParamsBuilder()
    .setDaily(daily)
    .setHourly(hourly)
    .setStartDate(options.startDate)
    .setEndDate(options.endDate)
    .setUnit(options.temperatureUnit)
    .set("wind_speed_unit", options.windSpeedUnit);

  return await getWeather(loc.lat, loc.lon, builder);
}

function dailyDataToRows(weatherData: WeatherData) {
  const dd0 = weatherData.daily(daily[0]);
  const time = dd0?.time;
  const t2m = dd0?.value;
  const ppm = weatherData.daily(daily[1])?.value;
  const rh2m = weatherData.daily(daily[2])?.value;
  const ws10m = weatherData.daily(daily[3])?.value;

  if (!(time && t2m && ppm && rh2m && ws10m)) return [];

  const rows = time.map((t, i) => {
    const t2mv = t2m.at(i);
    const ppmv = ppm.at(i);
    const rh2mv = rh2m.at(i);
    const ws10mv = ws10m.at(i);
    return { t, t2mv, ppmv, rh2mv, ws10mv };
  });

  return rows;
}

function hourlyDataToRows(weatherData: WeatherData, startDate: ISODateString) {
  const dd0 = weatherData.hourly(hourly[0]);
  const time = dd0?.time;
  const t2 = dd0?.value;
  const pp = weatherData.hourly(hourly[1])?.value;
  const rh2 = weatherData.hourly(hourly[2])?.value;
  const ws10 = weatherData.hourly(hourly[3])?.value;

  if (!(time && t2 && pp && rh2 && ws10)) return [];

  const rows = time.flatMap((t, i) => {
    if (getLocalISODate(t) !== startDate) return [];
    const t2mv = t2.at(i);
    const ppmv = pp.at(i);
    const rh2mv = rh2.at(i);
    const ws10mv = ws10.at(i);
    return [{ t, t2mv, ppmv, rh2mv, ws10mv }];
  });

  return rows;
}

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

const weekdayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
});

function TablePaginationActions(props: TablePaginationActionsProps) {
  const { count, page, rowsPerPage, onPageChange } = props;

  const handleFirstPageButtonClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    onPageChange(event, 0);
  };

  const handleBackButtonClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    onPageChange(event, page - 1);
  };

  const handleNextButtonClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    onPageChange(event, page + 1);
  };

  const handleLastPageButtonClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    onPageChange(event, Math.max(0, Math.ceil(count / rowsPerPage) - 1));
  };

  return (
    <Box sx={{ flexShrink: 0, ml: 2.5 }}>
      <IconButton
        onClick={handleFirstPageButtonClick}
        disabled={page === 0}
        aria-label="first page"
      >
        {<FirstPageIcon />}
      </IconButton>
      <IconButton
        onClick={handleBackButtonClick}
        disabled={page === 0}
        aria-label="previous page"
      >
        {<KeyboardArrowLeft />}
      </IconButton>
      <IconButton
        onClick={handleNextButtonClick}
        disabled={page >= Math.ceil(count / rowsPerPage) - 1}
        aria-label="next page"
      >
        {<KeyboardArrowRight />}
      </IconButton>
      <IconButton
        onClick={handleLastPageButtonClick}
        disabled={page >= Math.ceil(count / rowsPerPage) - 1}
        aria-label="last page"
      >
        {<LastPageIcon />}
      </IconButton>
    </Box>
  );
}

export default function WeatherTables() {
  const { location } = useLocation();
  const { options } = useOptions();
  const weatherLocation = useMemo(
    () => ({ lat: location.lat, lon: location.lon }),
    [location.lat, location.lon],
  );
  const temperature = temperatureLabels[options.temperatureUnit];
  const windSpeed = windSpeedLabels[options.windSpeedUnit];

  const [pageState, setPageState] = useState({ location, options, page: 0 });
  const page =
    hasSameCoordinates(pageState.location, location) &&
    pageState.options === options
      ? pageState.page
      : 0;
  const [rowsPerPage, setRowsPerPage] = useState(6);

  const [weatherState, setWeatherState] = useState<WeatherTableState>({
    location,
    options,
    status: "loading",
    dailyRows: [],
    hourlyRows: [],
  });
  const currentWeatherState: WeatherTableState =
    hasSameCoordinates(weatherState.location, location) &&
    weatherState.options === options
      ? weatherState
      : { location, options, status: "loading", dailyRows: [], hourlyRows: [] };
  const { dailyRows, hourlyRows } = currentWeatherState;

  const handleChangePage = (
    _event: React.MouseEvent<HTMLButtonElement> | null,
    newPage: number,
  ) => {
    setPageState({ location, options, page: newPage });
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPageState({ location, options, page: 0 });
  };

  useEffect(() => {
    let isCurrentRequest = true;

    getWeatherData(weatherLocation, options)
      .then((res) => {
        if (!isCurrentRequest) return;
        setWeatherState({
          location: weatherLocation,
          options,
          status: "loaded",
          dailyRows: dailyDataToRows(res),
          hourlyRows: hourlyDataToRows(res, options.startDate),
        });
      })
      .catch((error: unknown) => {
        if (!isCurrentRequest) return;
        console.error("Could not fetch weather data", error);
        setWeatherState({
          location: weatherLocation,
          options,
          status: "error",
          dailyRows: [],
          hourlyRows: [],
          error: "Could not load weather for this location and date range.",
        });
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [weatherLocation, options]);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        width: "100%",
        minWidth: 0,
      }}
    >
      {currentWeatherState.status === "loading" && (
        <Typography
          role="status"
          color="text.secondary"
          sx={{ textAlign: "center" }}
        >
          Loading weather data...
        </Typography>
      )}
      {currentWeatherState.status === "error" && (
        <Alert severity="error" role="alert">
          {currentWeatherState.error}
        </Alert>
      )}
      <Box component="section" aria-labelledby="hourly-weather-heading">
        <Typography
          id="hourly-weather-heading"
          component="h2"
          variant="h5"
          align="center"
          sx={{ mb: 2 }}
        >
          Hourly Data ·{" "}
          {dateFormatter.format(new Date(options.startDate + "T00:00:00"))}
        </Typography>
        <TableContainer
          variant="outlined"
          component={Paper}
          elevation={0}
          sx={{
            width: "100%",
            overflowX: "auto",
            "& .MuiTableHead-root .MuiTableCell-root": {
              bgcolor: "action.hover",
              fontWeight: 700,
            },
          }}
        >
          <Table size="small" sx={{ minWidth: 700 }}>
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell align="right">
                  Temperature&nbsp;({temperature})
                </TableCell>
                <TableCell align="right">Precipitation&nbsp;(%)</TableCell>
                <TableCell align="right">Humidity&nbsp;(%)</TableCell>
                <TableCell align="right">Wind&nbsp;({windSpeed})</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(rowsPerPage > 0
                ? hourlyRows.slice(
                    page * rowsPerPage,
                    page * rowsPerPage + rowsPerPage,
                  )
                : hourlyRows
              ).map((row) => (
                <TableRow key={row.t.getTime()}>
                  <TableCell component="th" scope="row">
                    {timeFormatter.format(row.t)}
                  </TableCell>
                  <TableCell align="right">
                    {formatValue(row.t2mv, 2)}
                  </TableCell>
                  <TableCell align="right">
                    {formatValue(row.ppmv, 0, "%")}
                  </TableCell>
                  <TableCell align="right">
                    {formatValue(row.rh2mv, 0, "%")}
                  </TableCell>
                  <TableCell align="right">
                    {formatValue(row.ws10mv, 2)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TablePagination
                  rowsPerPageOptions={[6, 12, { label: "All", value: -1 }]}
                  colSpan={5}
                  count={hourlyRows.length}
                  rowsPerPage={rowsPerPage}
                  page={page}
                  slotProps={{
                    select: {
                      inputProps: {
                        "aria-label": "rows per page",
                      },
                      native: true,
                    },
                  }}
                  onPageChange={handleChangePage}
                  onRowsPerPageChange={handleChangeRowsPerPage}
                  ActionsComponent={TablePaginationActions}
                />
              </TableRow>
            </TableFooter>
          </Table>
        </TableContainer>
      </Box>

      <Box component="section" aria-labelledby="daily-weather-heading">
        <Typography
          id="daily-weather-heading"
          component="h2"
          variant="h5"
          align="center"
          sx={{ mb: 2 }}
        >
          {dailyRows.length
            ? `${dailyRows.length}-Day Forecast`
            : "Daily Forecast"}
        </Typography>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 160px), 1fr))",
            gap: 2,
          }}
        >
          {dailyRows.map((row) => (
            <Card
              key={row.t.toDateString()}
              variant="outlined"
              sx={{
                height: "100%",
                borderTop: 3,
                borderTopColor: "primary.main",
              }}
            >
              <CardContent
                sx={{ textAlign: "center", "&:last-child": { pb: 2 } }}
              >
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {weekdayFormatter.format(row.t)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {dateFormatter.format(row.t)}
                </Typography>
                <Typography component="p" variant="h4" sx={{ my: 1.5 }}>
                  {formatValue(row.t2mv, 1, temperature)}
                </Typography>
                <Box sx={{ display: "grid", gap: 0.75 }}>
                  <Typography variant="body2" color="text.secondary">
                    Precipitation{" "}
                    <Box component="strong" sx={{ color: "text.primary" }}>
                      {formatValue(row.ppmv, 0, "%")}
                    </Box>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Humidity{" "}
                    <Box component="strong" sx={{ color: "text.primary" }}>
                      {formatValue(row.rh2mv, 0, "%")}
                    </Box>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Wind{" "}
                    <Box component="strong" sx={{ color: "text.primary" }}>
                      {formatValue(row.ws10mv, 2, " " + windSpeed)}
                    </Box>
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
