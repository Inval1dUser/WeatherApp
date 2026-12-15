import {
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
} from '@mui/material';
import { getWeather } from '../api/client';
import { createOpenMeteoParamsBuilder } from '../api/openmeteo/OpenMeteoParamsBuilder';
import type { DailyVariable, HourlyVariable, ISODateString } from '../types/openmeteo/paramTypes';
import { useEffect, useState } from 'react';
import { useLocation } from '../context/LocationContext';
import FirstPageIcon from '@mui/icons-material/FirstPage';
import KeyboardArrowLeft from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRight from '@mui/icons-material/KeyboardArrowRight';
import LastPageIcon from '@mui/icons-material/LastPage';
import type WeatherData from '../api/openmeteo/WeatherData';

interface Location {
  lat: number,
  lon: number
}

interface Row {
  t: Date;
  t2mv: string | undefined;
  ppmv: string | undefined;
  rh2mv: string | undefined;
  ws10mv: string | undefined;
}

interface WeatherTableState {
  location: Location;
  status: 'loading' | 'loaded' | 'error';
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
  "wind_speed_10m_max"
];

const hourly: HourlyVariable[] = [
  "temperature_2m",
  "precipitation_probability",
  "relative_humidity_2m",
  "wind_speed_10m"
];

async function getWeatherData(loc: Location) {
  const builder = createOpenMeteoParamsBuilder()
    .setDaily(daily)
    .setHourly(hourly)
    .setUnit("fahrenheit")
    .set("wind_speed_unit", "mph");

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

function hourlyDataToRows(weatherData: WeatherData) {
  const today = getLocalISODate();

  const dd0 = weatherData.hourly(hourly[0]);
  const time = dd0?.time;
  const t2 = dd0?.value;
  const pp = weatherData.hourly(hourly[1])?.value;
  const rh2 = weatherData.hourly(hourly[2])?.value;
  const ws10 = weatherData.hourly(hourly[3])?.value;

  if (!(time && t2 && pp && rh2 && ws10)) return [];

  const rows = time.flatMap((t, i) => {
    if (getLocalISODate(t) !== today) return [];
    const t2mv = t2.at(i)?.toFixed(2);
    const ppmv = pp.at(i)?.toString();
    const rh2mv = rh2.at(i)?.toFixed(2);
    const ws10mv = ws10.at(i)?.toFixed(2);
    return [{ t, t2mv, ppmv, rh2mv, ws10mv }];
  });

  return rows;
}

function getLocalISODate(date = new Date()): ISODateString {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}` as ISODateString;
}

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
});

const weekdayFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
});

function TablePaginationActions(props: TablePaginationActionsProps) {
  const { count, page, rowsPerPage, onPageChange } = props;

  const handleFirstPageButtonClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    onPageChange(event, 0);
  };

  const handleBackButtonClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onPageChange(event, page - 1);
  };

  const handleNextButtonClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    onPageChange(event, page + 1);
  };

  const handleLastPageButtonClick = (event: React.MouseEvent<HTMLButtonElement>) => {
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
        {<KeyboardArrowRight /> }
      </IconButton>
      <IconButton
        onClick={handleLastPageButtonClick}
        disabled={page >= Math.ceil(count / rowsPerPage) - 1}
        aria-label="last page"
      >
        {<LastPageIcon /> }
      </IconButton>
    </Box>
  );
}

export default function WeatherTables() {
  const { location } = useLocation();

  const [pageState, setPageState] = useState({ location, page: 0 });
  const page = pageState.location === location ? pageState.page : 0;
  const [rowsPerPage, setRowsPerPage] = useState(6);

  const [weatherState, setWeatherState] = useState<WeatherTableState>({
    location,
    status: 'loading',
    dailyRows: [],
    hourlyRows: [],
  });
  const currentWeatherState =
    weatherState.location === location
      ? weatherState
      : { location, status: 'loading' as const, dailyRows: [], hourlyRows: [] };
  const { dailyRows, hourlyRows } = currentWeatherState;

  const handleChangePage = (
    _event: React.MouseEvent<HTMLButtonElement> | null,
    newPage: number,
  ) => {
    setPageState({ location, page: newPage });
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPageState({ location, page: 0 });
  };

  useEffect(() => {
    let isCurrentRequest = true;

    getWeatherData(location)
      .then((res) => {
        if (!isCurrentRequest) return;
        setWeatherState({
          location,
          status: 'loaded',
          dailyRows: dailyDataToRows(res),
          hourlyRows: hourlyDataToRows(res),
        });
      })
      .catch((error: unknown) => {
        if (!isCurrentRequest) return;
        console.error('Could not fetch weather data', error);
        setWeatherState({
          location,
          status: 'error',
          dailyRows: [],
          hourlyRows: [],
          error: 'Could not load weather for this location.',
        });
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [location]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        width: '100%',
        minWidth: 0,
      }}
    >
      {(currentWeatherState.status === 'loading' ||
        currentWeatherState.status === 'error') && (
        <Box
          role={currentWeatherState.status === 'error' ? 'alert' : 'status'}
          sx={{ gridColumn: '1 / -1', textAlign: 'center' }}
        >
          {currentWeatherState.error || 'Loading weather data...'}
        </Box>
      )}
      <Box component="section" aria-labelledby="todays-weather-heading">
        <Typography
          id="todays-weather-heading"
          component="h2"
          variant="h5"
          sx={{ mb: 2 }}
        >
          Hourly Data
        </Typography>
        <TableContainer
          component={Paper}
          elevation={0}
          sx={{
            width: '100%',
            overflowX: 'auto',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--social-bg)',
            color: 'var(--text)',
            '& .MuiTableCell-root': {
              color: 'var(--text)',
              borderColor: 'var(--border)',
            },
            '& .MuiTableHead-root .MuiTableCell-root': {
              color: 'var(--text-h)',
              backgroundColor: 'var(--code-bg)',
              fontWeight: 700,
            },
            '& .MuiTablePagination-root, & .MuiTablePagination-selectIcon, & .MuiIconButton-root': {
              color: 'var(--text)',
            },
          }}
        >
          <Table size="small" sx={{ minWidth: 700 }}>
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell align="right">Temperature&nbsp;(°F)</TableCell>
                <TableCell align="right">Precipitation&nbsp;(%)</TableCell>
                <TableCell align="right">Humidity&nbsp;(%)</TableCell>
                <TableCell align="right">Wind&nbsp;(mph)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(rowsPerPage > 0
                ? hourlyRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                : hourlyRows
              ).map((row) => (
                <TableRow key={row.t.getTime()}>
                  <TableCell component="th" scope="row">
                    {timeFormatter.format(row.t)}
                  </TableCell>
                  <TableCell align="right">{row.t2mv}</TableCell>
                  <TableCell align="right">{`${row.ppmv}%`}</TableCell>
                  <TableCell align="right">{`${Number(row.rh2mv).toFixed(0)}%`}</TableCell>
                  <TableCell align="right">{row.ws10mv}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TablePagination
                  rowsPerPageOptions={[6, 12, { label: 'All', value: -1 }]}
                  colSpan={5}
                  count={hourlyRows.length}
                  rowsPerPage={rowsPerPage}
                  page={page}
                  slotProps={{
                    select: {
                      inputProps: {
                        'aria-label': 'rows per page',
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

      <Box component="section" aria-labelledby="seven-day-weather-heading">
        <Typography
          id="seven-day-weather-heading"
          component="h2"
          variant="h5"
          sx={{ mb: 2 }}
        >
          7-Day Forecast
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
            gap: 2,
          }}
        >
          {dailyRows.map((row) => (
            <Card
              key={row.t.toDateString()}
              variant="outlined"
              sx={{
                height: '100%',
                color: 'var(--text)',
                backgroundColor: 'var(--social-bg)',
                borderColor: 'var(--border)',
                borderTop: '3px solid var(--accent)',
              }}
            >
              <CardContent sx={{ '&:last-child': { pb: 2 } }}>
                <Typography
                  variant="subtitle1"
                  sx={{ color: 'var(--text-h)', fontWeight: 700 }}
                >
                  {weekdayFormatter.format(row.t)}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text)' }}>
                  {dateFormatter.format(row.t)}
                </Typography>
                <Typography
                  component="p"
                  variant="h4"
                  sx={{ my: 1.5, color: 'var(--text-h)' }}
                >
                  {row.t2mv === undefined ? '—' : Number(row.t2mv).toFixed(1)}°F
                </Typography>
                <Box sx={{ display: 'grid', gap: 0.75 }}>
                  <Typography variant="body2" sx={{ color: 'var(--text)' }}>
                    Precipitation <strong>{row.ppmv ?? '—'}%</strong>
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--text)' }}>
                    Humidity <strong>{Number(row.rh2mv).toFixed(0) ?? '—'}%</strong>
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--text)' }}>
                    Wind <strong>{row.ws10mv ?? '—'} mph</strong>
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