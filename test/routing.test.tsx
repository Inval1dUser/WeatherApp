// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import AppRoutes from "../src/AppRoutes";
import { renderWithProviders, type RenderOptions } from "./helpers/renderWithProviders";

// Mapbox needs WebGL, which jsdom doesn't have; Map has its own tests in map.test.tsx.
vi.mock("../src/map/Map", () => ({
  default: () => <div data-testid="map">Weather map</div>,
}));

// No network in these tests: the pages render with stubbed services.
vi.mock("../src/api/client", () => ({
  getWeather: vi.fn(() => new Promise(() => {})),
}));
vi.mock("../src/api/openmeteo/mapboxGeocoding", () => ({
  reverseGeocode: vi.fn(async () => "New York, New York"),
}));
vi.mock("../src/api/openmeteo/Geocoding", () => ({
  searchLocations: vi.fn(async () => []),
}));

function renderAt(path: string, auth: RenderOptions = {}) {
  return renderWithProviders(<AppRoutes />, { path, ...auth });
}

const loggedIn = { isLoggedIn: true };
const loggedOut = { isLoggedIn: false };

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("Public routes", () => {
  it("shows the home page with the navbar, location, map and forecast", async () => {
    renderAt("/", loggedOut);

    expect(
      await screen.findByRole("heading", { level: 1, name: "New York, New York" }),
    ).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Search locations" })).toBeTruthy();
    expect(screen.getByTestId("map")).toBeTruthy();
    expect(screen.getByText("Loading weather data...")).toBeTruthy();
  });

  it("shows the About Us page to a logged-out user", () => {
    renderAt("/aboutUs", loggedOut);

    expect(screen.getByRole("heading", { level: 1, name: "About Us" })).toBeTruthy();
    expect(screen.getByText("Austin Butcher")).toBeTruthy();
  });

  it("shows the 404 page for an unknown path", () => {
    renderAt("/no-such-page", loggedIn);

    expect(screen.getByRole("heading", { name: "404 - Not Found" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to About Us" })).toBeTruthy();
  });
});

describe("Protected Map page", () => {
  it("shows the full-screen map to a logged-in user", () => {
    renderAt("/map", loggedIn);

    expect(screen.getByTestId("map")).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Search locations" })).toBeTruthy();
  });

  it("redirects a logged-out user to About Us and opens the login form", () => {
    renderAt("/map", loggedOut);

    // The login dialog is modal, so the page behind it is hidden from the accessibility tree.
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Login" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 1, name: "About Us", hidden: true }),
    ).toBeTruthy();
    expect(screen.queryByTestId("map")).toBeNull();
  });

  it("shows a loading message while the session check runs", () => {
    renderAt("/map", { isLoggedIn: false, isLoading: true });

    expect(screen.getByText("Loading...")).toBeTruthy();
    expect(screen.queryByTestId("map")).toBeNull();
    expect(screen.queryByRole("heading", { name: "About Us" })).toBeNull();
  });
});

describe("Navbar navigation", () => {
  it("opens the Map page from the navbar without reloading", () => {
    renderAt("/", loggedIn);
    const homeMap = screen.getByTestId("map");

    fireEvent.click(screen.getByRole("link", { name: "Map" }));

    // The home page's map is gone and the Map page's map is shown in its place.
    expect(homeMap.isConnected).toBe(false);
    expect(screen.getByTestId("map")).toBeTruthy();
    expect(screen.queryByText("Loading weather data...")).toBeNull();
  });

  it("sends a logged-out user who clicks Map to About Us with the login form open", () => {
    renderAt("/", loggedOut);

    fireEvent.click(screen.getByRole("link", { name: "Map" }));

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Login" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 1, name: "About Us", hidden: true }),
    ).toBeTruthy();
  });

  it("opens About Us and returns home with the WeatherApp link", async () => {
    renderAt("/", loggedOut);

    fireEvent.click(screen.getByRole("link", { name: "About Us" }));
    expect(screen.getByRole("heading", { level: 1, name: "About Us" })).toBeTruthy();

    fireEvent.click(screen.getByRole("link", { name: "WeatherApp" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "New York, New York" }),
    ).toBeTruthy();
  });
});
