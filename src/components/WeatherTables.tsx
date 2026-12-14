import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import { Box } from '@mui/material';
import { getWeather } from '../api/client';
import { createOpenMeteoParamsBuilder } from '../api/openmeteo/OpenMeteoParamsBuilder';
import type { DailyVariable } from '../types/openmeteo/paramTypes';
import { useContext, useEffect, useState } from 'react';
import { LocationContext } from '../main';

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

async function getDataAsRows(loc: Location): Promise<Row[]> {
  const daily: DailyVariable[] = [
    "temperature_2m_mean",
    "precipitation_probability_max",
    "relative_humidity_2m_mean",
    "wind_speed_10m_max"
  ];
  
  const builder = createOpenMeteoParamsBuilder()
    .setDaily(daily)
    .setUnit("fahrenheit")
    .set("wind_speed_unit", "mph");
  
  const data = await getWeather(loc.lat, loc.lon, builder);

  const dd0 = data.daily(daily[0]);
  const time = dd0?.time;
  const t2m = dd0?.value;
  const ppm = data.daily(daily[1])?.value;
  const rh2m = data.daily(daily[2])?.value;
  const ws10m = data.daily(daily[3])?.value;

  if (!(time && t2m && ppm && rh2m && ws10m)) return [];

  const rows = time.map((t, i) => {
    const t2mv = t2m.at(i)?.toFixed(2);
    const ppmv = ppm.at(i)?.toFixed(2);
    const rh2mv = rh2m.at(i)?.toFixed(2);
    const ws10mv = ws10m.at(i)?.toFixed(2);
    return { t, t2mv, ppmv, rh2mv, ws10mv };
  });

  return rows;
}

export default function WeatherTables() {
  const { location } = useContext(LocationContext);
  const [rows, setRows] = useState<Row[]>([]);

  useEffect(() => {
    getDataAsRows(location).then((res) => setRows(res));
  }, [location]);

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 1fr)' },
        gap: 4,
        width: '100%',
        alignItems: 'start',
      }}
    >
      <Box>
        <h3 style={{ textAlign: 'center', marginTop: 0 }}>Today's Data</h3>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell align="right"></TableCell>
                <TableCell align="right">Temperature&nbsp;(°F)</TableCell>
                <TableCell align="right">Precipitation</TableCell>
                <TableCell align="right">Humidity</TableCell>
                <TableCell align="right">Wind&nbsp;(mph)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.t.toDateString()}>
                  <TableCell component="th" scope="row">
                    {row.t.toDateString()}
                  </TableCell>
                  <TableCell align="right">{row.t2mv}</TableCell>
                  <TableCell align="right">{row.ppmv}</TableCell>
                  <TableCell align="right">{row.rh2mv}</TableCell>
                  <TableCell align="right">{row.ws10mv}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <Box>
        <h3 style={{ textAlign: 'center', marginTop: 0 }}>7-Day Data</h3>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell align="right"></TableCell>
                <TableCell align="right">Temperature&nbsp;(°F)</TableCell>
                <TableCell align="right">Precipitation</TableCell>
                <TableCell align="right">Humidity</TableCell>
                <TableCell align="right">Wind&nbsp;(mph)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.t.toDateString()}>
                  <TableCell component="th" scope="row">
                    {row.t.toDateString()}
                  </TableCell>
                  <TableCell align="right">{row.t2mv}</TableCell>
                  <TableCell align="right">{row.ppmv}</TableCell>
                  <TableCell align="right">{row.rh2mv}</TableCell>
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