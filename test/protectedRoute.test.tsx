// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes } from "react-router";
import { AuthContext } from "../src/AuthContext";
import ProtectedRoute from "../src/components/ProtectedRoute";

interface AuthState {
  isLoggedIn: boolean;
  isLoading: boolean;
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <>
            <h1>Home page</h1>
            <Link to="/map">Map</Link>
            <Link to="/aboutUs">About Us</Link>
          </>
        }
      />
      <Route path="/aboutUs" element={<h1>About Us page</h1>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/map" element={<h1>Map page</h1>} />
      </Route>
      <Route path="*" element={<h1>404 - Not Found</h1>} />
    </Routes>
  );
}

function renderAt(path: string, auth: AuthState) {
  const ui = (state: AuthState) => (
    <AuthContext.Provider value={{ ...state, setIsLoggedIn: vi.fn() }}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthContext.Provider>
  );

  const result = render(ui(auth));
  return { rerender: (next: AuthState) => result.rerender(ui(next)) };
}

const loggedIn = { isLoggedIn: true, isLoading: false };
const loggedOut = { isLoggedIn: false, isLoading: false };
const checkingSession = { isLoggedIn: false, isLoading: true };

afterEach(() => {
  cleanup();
});

describe("ProtectedRoute", () => {
  it("shows the protected page to a logged-in user", () => {
    renderAt("/map", loggedIn);

    expect(screen.getByRole("heading", { name: "Map page" })).toBeTruthy();
  });

  it("redirects a logged-out user to About Us", () => {
    renderAt("/map", loggedOut);

    expect(screen.getByRole("heading", { name: "About Us page" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Map page" })).toBeNull();
  });

  it("shows a loading message while the session check runs", () => {
    renderAt("/map", checkingSession);

    expect(screen.getByText("Loading...")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Map page" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "About Us page" })).toBeNull();
  });

  it("shows the protected page once the session check finds a login", () => {
    const { rerender } = renderAt("/map", checkingSession);

    rerender(loggedIn);

    expect(screen.getByRole("heading", { name: "Map page" })).toBeTruthy();
  });

  it("throws when used outside the auth provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() =>
      render(
        <MemoryRouter initialEntries={["/map"]}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/map" element={<h1>Map page</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>,
      ),
    ).toThrow("useAuth must be used inside AuthContext.Provider");

    vi.restoreAllMocks();
  });
});

describe("Routing", () => {
  it("lets a logged-out user open the public pages", () => {
    renderAt("/", loggedOut);
    expect(screen.getByRole("heading", { name: "Home page" })).toBeTruthy();
    cleanup();

    renderAt("/aboutUs", loggedOut);
    expect(screen.getByRole("heading", { name: "About Us page" })).toBeTruthy();
  });

  it("shows the 404 page for an unknown path", () => {
    renderAt("/no-such-page", loggedIn);

    expect(
      screen.getByRole("heading", { name: "404 - Not Found" }),
    ).toBeTruthy();
  });

  it("navigates between pages with links, without reloading", () => {
    renderAt("/", loggedIn);

    fireEvent.click(screen.getByRole("link", { name: "Map" }));

    expect(screen.getByRole("heading", { name: "Map page" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Home page" })).toBeNull();
  });

  it("sends a logged-out user who clicks the Map link to About Us", () => {
    renderAt("/", loggedOut);

    fireEvent.click(screen.getByRole("link", { name: "Map" }));

    expect(screen.getByRole("heading", { name: "About Us page" })).toBeTruthy();
  });
});
