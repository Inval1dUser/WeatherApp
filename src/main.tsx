import Box from "@mui/material/Box";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";

import "./index.css";
import App from "./App.tsx";
import Navbar from "./components/Navbar";
import { LocationProvider } from "./context/LocationContext";
import Map from "./map/Map.tsx";

function Root() {
  return (
    <LocationProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<App />} />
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
        </Routes>
      </BrowserRouter>
    </LocationProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
