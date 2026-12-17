import { useState, type ReactNode } from "react";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { ThemeProvider } from "@mui/material";
import { AuthContext } from "../../src/AuthContext";
import { LocationProvider, useLocation } from "../../src/providers/LocationContext";
import { OptionProvider, useOptions } from "../../src/providers/OptionContext";
import theme from "../../src/providers/theme";

// jsdom has no matchMedia; MUI's theme uses it to read the system color scheme.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

export interface RenderOptions {
  path?: string;
  isLoggedIn?: boolean;
  isLoading?: boolean;
  setIsLoggedIn?: (value: boolean) => void;
}

// Shows the shared location and options so tests can check what a component changed.
export function StateProbe() {
  const { location } = useLocation();
  const { options } = useOptions();
  return (
    <output data-testid="state">
      {JSON.stringify({ location, options })}
    </output>
  );
}

export function readState(element: HTMLElement) {
  return JSON.parse(element.textContent ?? "{}");
}

function TestAuthProvider({
  children,
  isLoggedIn = false,
  isLoading = false,
  setIsLoggedIn,
}: RenderOptions & { children: ReactNode }) {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn);
  return (
    <AuthContext.Provider
      value={{
        isLoggedIn: loggedIn,
        isLoading,
        setIsLoggedIn: (value) => {
          setIsLoggedIn?.(value);
          setLoggedIn(value);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// The same providers as main.tsx, with a MemoryRouter and a test auth state.
export function renderWithProviders(ui: ReactNode, options: RenderOptions = {}) {
  return render(
    <ThemeProvider theme={theme}>
      <TestAuthProvider {...options}>
        <LocationProvider>
          <OptionProvider>
            <MemoryRouter initialEntries={[options.path ?? "/"]}>
              {ui}
            </MemoryRouter>
          </OptionProvider>
        </LocationProvider>
      </TestAuthProvider>
    </ThemeProvider>,
  );
}
