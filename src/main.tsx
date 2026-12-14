import Box from "@mui/material/Box";
import { createContext, StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";

import "./index.css";
import App from "./App.tsx";
import Navbar from "./components/Navbar";
import Map from "./map/Map.tsx";

export const LocationContext = createContext({
  location: { lat: 40.77, lon: -74 },
  setLocation: (_location: { lat: number; lon: number }) => {},
});

function Root() {
  const [location, setLocation] = useState({ lat: 40.77, lon: -74 });

  return (
    <LocationContext.Provider value={{ location, setLocation }}>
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
    </LocationContext.Provider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
