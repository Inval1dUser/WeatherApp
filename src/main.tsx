import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { CssBaseline, ThemeProvider } from "@mui/material";

import AppRoutes from "./AppRoutes.tsx";
import AuthProvider from "./AuthProvider.tsx";
import { LocationProvider } from "./providers/LocationContext.tsx";
import { OptionProvider } from "./providers/OptionContext.ts";
import theme from "./providers/theme.tsx";

function Root() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <LocationProvider>
          <OptionProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </OptionProvider>
        </LocationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
