import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import { Box, IconButton, TableFooter, TablePagination } from "@mui/material";
import { getWeather } from "../api/client";
import { createOpenMeteoParamsBuilder } from "../api/openmeteo/OpenMeteoParamsBuilder";
import type {
  DailyVariable,
  HourlyVariable,
  ISODateString,
} from "../types/openmeteo/paramTypes";
import { useEffect, useState } from "react";
import { useLocation, type Location } from "../context/LocationContext";
import {
  temperatureLabels,
  useOptions,
  windSpeedLabels,
  type Options,
} from "../context/OptionContext";
import FirstPageIcon from "@mui/icons-material/FirstPage";
import KeyboardArrowLeft from "@mui/icons-material/KeyboardArrowLeft";
import KeyboardArrowRight from "@mui/icons-material/KeyboardArrowRight";
import LastPageIcon from "@mui/icons-material/LastPage";
import type WeatherData from "../api/openmeteo/WeatherData";
import { getLocalISODate } from "../logic/dateUtils";

interface Row {
  t: Date;
  t2mv: string | undefined;
  ppmv: string | undefined;
  rh2mv: string | undefined;
  ws10mv: string | undefined;
}

interface WeatherTableState {
  location: Location;
  options: Options;
  status: "loading" | "loaded" | "error";
  dailyRows: Row[];
  hourlyRows: Row[];
  error?: string;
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
    const t2mv = t2m.at(i)?.toFixed(2);
    const ppmv = ppm.at(i)?.toString();
    const rh2mv = rh2m.at(i)?.toFixed(2);
    const ws10mv = ws10m.at(i)?.toFixed(2);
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
    const t2mv = t2.at(i)?.toFixed(2);
    const ppmv = pp.at(i)?.toString();
    const rh2mv = rh2.at(i)?.toFixed(2);
    const ws10mv = ws10.at(i)?.toFixed(2);
    return [{ t, t2mv, ppmv, rh2mv, ws10mv }];
  });

  return rows;
}

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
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
  const temperature = temperatureLabels[options.temperatureUnit];
  const windSpeed = windSpeedLabels[options.windSpeedUnit];

  const [pageState, setPageState] = useState({ location, options, page: 0 });
  const page =
    pageState.location === location && pageState.options === options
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
    weatherState.location === location && weatherState.options === options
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

    getWeatherData(location, options)
      .then((res) => {
        if (!isCurrentRequest) return;
        setWeatherState({
          location,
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
          location,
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
  }, [location, options]);

  const emptyHourlyRows =
    page > 0 ? Math.max(0, (page + 1) * rowsPerPage - hourlyRows.length) : 0;

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          md: "minmax(0, 1fr) minmax(0, 1fr)",
        },
        gap: 4,
        width: "100%",
        alignItems: "start",
      }}
    >
      {(currentWeatherState.status === "loading" ||
        currentWeatherState.status === "error") && (
        <Box
          role={currentWeatherState.status === "error" ? "alert" : "status"}
          sx={{ gridColumn: "1 / -1", textAlign: "center" }}
        >
          {currentWeatherState.error || "Loading weather data..."}
        </Box>
      )}
      <Box>
        <h3 style={{ textAlign: "center", marginTop: 0 }}>Today's Data</h3>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell align="right"></TableCell>
                <TableCell align="right">
                  Temperature&nbsp;({temperature})
                </TableCell>
                <TableCell align="right">Precipitation</TableCell>
                <TableCell align="right">Humidity</TableCell>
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
                  <TableCell align="right">{row.t2mv}</TableCell>
                  <TableCell align="right">{`${row.ppmv}%`}</TableCell>
                  <TableCell align="right">{`${row.rh2mv}%`}</TableCell>
                  <TableCell align="right">{row.ws10mv}</TableCell>
                </TableRow>
              ))}
              {emptyHourlyRows > 0 && (
                <TableRow style={{ height: 53 * emptyHourlyRows }}>
                  <TableCell colSpan={6} />
                </TableRow>
              )}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TablePagination
                  rowsPerPageOptions={[6, 12, { label: "All", value: -1 }]}
                  colSpan={3}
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

      <Box>
        <h3 style={{ textAlign: "center", marginTop: 0 }}>7-Day Data</h3>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell align="right"></TableCell>
                <TableCell align="right">
                  Temperature&nbsp;({temperature})
                </TableCell>
                <TableCell align="right">Precipitation</TableCell>
                <TableCell align="right">Humidity</TableCell>
                <TableCell align="right">Wind&nbsp;({windSpeed})</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {dailyRows.map((row) => (
                <TableRow key={row.t.toDateString()}>
                  <TableCell component="th" scope="row">
                    {dateFormatter.format(row.t)}
                  </TableCell>
                  <TableCell align="right">{row.t2mv}</TableCell>
                  <TableCell align="right">{`${row.ppmv}%`}</TableCell>
                  <TableCell align="right">{`${row.rh2mv}%`}</TableCell>
                  <TableCell align="right">{row.ws10mv}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
