import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

import Navbar from "./components/Navbar";
import OptionsPopup from "./components/OptionsPopup";
import WeatherTables from "./components/WeatherTables";
import Map from "./map/Map";
import { useLocation } from "./providers/LocationContext";

function App() {
  const { location } = useLocation();

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100dvh",
      }}
    >
      <Navbar />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          gap: 3,
          pt: 2,
          pb: 3,
        }}
      >
        <Typography component="h1" variant="h4" align="center">
          {location.name ?? `${location.lat.toFixed(2)}, ${location.lon.toFixed(2)}`}
        </Typography>
        <Box
          component="section"
          aria-label="Interactive map"
          sx={{
            display: "flex",
            flexDirection: "row",
            alignItems: "stretch",
            justifyContent: "center",
            height: "60vh",
            minHeight: 300,
            gap: { xs: 0, sm: 2 },
            px: { xs: 1.5, sm: 0 },
          }}
        >
          {/* Hidden on xs while empty so the map uses full mobile width */}
          <Box sx={{ display: { xs: "none", sm: "block" }, flex: 1, minWidth: 0 }} />

          <Paper
            variant="outlined"
            sx={{
              position: "relative",
              display: "grid",
              flex: 10,
              minWidth: 0,
              height: "100%",
              overflow: "hidden",
            }}
          >
            <OptionsPopup />
            <Map />
          </Paper>

          <Box sx={{ display: { xs: "none", sm: "block" }, flex: 1, minWidth: 0 }} />
        </Box>

        <Box
          component="section"
          sx={{
            width: "100%",
            minWidth: 0,
            px: "clamp(12px, 2vw, 32px)",
          }}
        >
          <WeatherTables />
        </Box>
      </Box>

      <Box
        component="footer"
        sx={{
          py: 2,
          px: 2,
          borderTop: 1,
          borderColor: "divider",
          textAlign: "center",
        }}
      >
        <Typography variant="body2" color="text.secondary">
          © 2026 WeatherApp. All rights reserved.
        </Typography>
      </Box>
    </Box>
  );
}

export default App;