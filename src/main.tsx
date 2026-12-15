import Box from "@mui/material/Box";
import { createContext, StrictMode, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { AuthContext } from "./AuthContext";
import ProtectedRoute from "./components/ProtectedRoute.tsx";

import App from "./App.tsx";
import Navbar from "./components/Navbar";
import Map from "./map/Map.tsx";
import NotFound from "./notFound/NotFound.tsx";
import { CssBaseline, ThemeProvider } from "@mui/material";
import theme from "./providers/theme.tsx";
// import AboutUs from "./aboutUs/ AboutUs.tsx";

export const LocationContext = createContext({
  location: { lat: 40.77, lon: -74 },
  setLocation: (_location: { lat: number; lon: number }) => {},
});

function Root() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [location, setLocation] = useState({ lat: 40.77, lon: -74 });

  useEffect(() => {
    const controller = new AbortController();

    const checkSession = async () => {
      try {
        const res = await fetch("/api/me", {
          signal: controller.signal,
        });

        setIsLoggedIn(res.ok);
      } catch {
        if (!controller.signal.aborted) {
          setIsLoggedIn(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    checkSession();

    return () => controller.abort();
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline>
        <AuthContext.Provider value={{ isLoggedIn, setIsLoggedIn, isLoading }}>
          <LocationContext.Provider value={{ location, setLocation }}>
            <BrowserRouter>
              <Routes>
                {/* <Route path="/aboutUs" element={<AboutUs />} /> */}
                <Route path="*" element={<NotFound />} />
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
                        <Box
                          component="main"
                          sx={{ display: "grid", minHeight: 0 }}
                        >
                          <Map />
                        </Box>
                      </Box>
                    }
                  />
                </Route>
              </Routes>
            </BrowserRouter>
          </LocationContext.Provider>
        </AuthContext.Provider>
      </CssBaseline>
    </ThemeProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
