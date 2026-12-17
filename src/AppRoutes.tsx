import Box from "@mui/material/Box";
import { Route, Routes } from "react-router";

import App from "./App.tsx";
import AboutUs from "./aboutUs/AboutUs.tsx";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute.tsx";
import Map from "./map/Map.tsx";
import NotFound from "./notFound/NotFound.tsx";

// The app's routes. main.tsx wraps them in a BrowserRouter; tests use a MemoryRouter.
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/aboutUs" element={<AboutUs />} />
      <Route path="/" element={<App />} />
      <Route element={<ProtectedRoute />}>
        <Route
          path="/map"
          element={
            <Box
              sx={{
                display: "grid",
                gridTemplate: "auto minmax(0, 1fr) / minmax(0, 1fr)",
                height: "100dvh",
                textAlign: "center",
              }}
            >
              <Navbar />
              <Box component="main" sx={{ display: "grid", minHeight: 0 }}>
                <Map />
              </Box>
            </Box>
          }
        />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
