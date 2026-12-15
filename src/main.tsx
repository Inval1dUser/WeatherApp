import Box from "@mui/material/Box";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { AuthContext } from "./context/AuthContext.tsx";
import ProtectedRoute from "./components/ProtectedRoute.tsx";
import { OptionProvider } from "./context/OptionContext";

import App from "./App.tsx";
import Navbar from "./components/Navbar";
import { LocationProvider } from "./context/LocationContext";
import Map from "./map/Map.tsx";
import NotFound from "./notFound/NotFound.tsx";
import { CssBaseline, ThemeProvider } from "@mui/material";
import theme from "./providers/theme.tsx";
import AboutUs from "./aboutUs/AboutUs.tsx";

function Root() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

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
      <CssBaseline />
      <AuthContext.Provider value={{ isLoggedIn, setIsLoggedIn, isLoading }}>
        <LocationProvider>
          <OptionProvider>
            <BrowserRouter>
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
                <Route path="*" element={<NotFound />} />
              </Routes>
            </BrowserRouter>
          </OptionProvider>
        </LocationProvider>
      </AuthContext.Provider>
    </ThemeProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
