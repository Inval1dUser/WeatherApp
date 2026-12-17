// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import Navbar from "../src/components/Navbar";
import { searchLocations } from "../src/api/openmeteo/Geocoding";
import { logout } from "../src/api/authClient";
import {
  readState,
  renderWithProviders,
  StateProbe,
  type RenderOptions,
} from "./helpers/renderWithProviders";

vi.mock("../src/api/openmeteo/Geocoding", () => ({
  searchLocations: vi.fn(),
}));
vi.mock("../src/api/authClient", () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}));
vi.mock("../src/api/openmeteo/mapboxGeocoding", () => ({
  reverseGeocode: vi.fn(async () => null),
}));

const searchMock = vi.mocked(searchLocations);
const logoutMock = vi.mocked(logout);

const portland = {
  name: "Portland",
  latitude: 45.5152,
  longitude: -122.6784,
  admin1: "Oregon",
  country: "United States",
};
const portlandMaine = {
  name: "Portland",
  latitude: 43.6591,
  longitude: -70.2568,
  admin1: "Maine",
  country: "United States",
};

function renderNavbar(auth: RenderOptions = {}) {
  return renderWithProviders(
    <>
      <Navbar />
      <StateProbe />
    </>,
    auth,
  );
}

function search(text: string) {
  fireEvent.change(screen.getByRole("searchbox", { name: "Search locations" }), {
    target: { value: text },
  });
}

function currentLocation() {
  return readState(screen.getByTestId("state")).location;
}

beforeEach(() => {
  window.localStorage.clear();
  searchMock.mockReset();
  logoutMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("Navbar location search", () => {
  it("shows matching places and moves to the one the user picks", async () => {
    searchMock.mockResolvedValue([portland, portlandMaine]);
    renderNavbar();

    search("Portland");

    expect(await screen.findByText("Searching locations...")).toBeTruthy();
    expect(await screen.findByText("Choose a location")).toBeTruthy();
    expect(searchMock).toHaveBeenCalledWith("Portland");
    expect(screen.getByText("Maine, United States")).toBeTruthy();

    fireEvent.click(screen.getByText("Oregon, United States"));

    expect(currentLocation()).toEqual({
      lat: 45.5152,
      lon: -122.6784,
      name: "Portland, Oregon",
    });
    expect(screen.queryByText("Choose a location")).toBeNull();
  });

  it("picks the top result when the user presses Enter", async () => {
    searchMock.mockResolvedValue([portland, portlandMaine]);
    renderNavbar();

    search("Portland");
    await screen.findByText("Choose a location");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });

    expect(currentLocation().name).toBe("Portland, Oregon");
  });

  it("closes the results when the user presses Escape", async () => {
    searchMock.mockResolvedValue([portland]);
    renderNavbar();

    search("Portland");
    await screen.findByText("Choose a location");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });

    expect(screen.queryByText("Choose a location")).toBeNull();
  });

  it("moves straight to typed coordinates without a place search", async () => {
    renderNavbar();

    search("40.5, -73.25");

    await vi.waitFor(() =>
      expect(currentLocation()).toMatchObject({ lat: 40.5, lon: -73.25 }),
    );
    expect(searchMock).not.toHaveBeenCalled();
  });

  it("asks for both numbers when only one coordinate is typed", async () => {
    renderNavbar();

    search("40.5,");

    expect(
      await screen.findByText("Enter both latitude and longitude values."),
    ).toBeTruthy();
    expect(searchMock).not.toHaveBeenCalled();
  });

  it("rejects coordinates that are out of range", async () => {
    renderNavbar();

    search("95, 10");

    expect(
      await screen.findByText(
        "Coordinates must be within valid latitude and longitude ranges.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("searchbox").getAttribute("aria-invalid")).toBe("true");
  });

  it("shows the error when the search fails", async () => {
    searchMock.mockRejectedValue(new Error("No matching location found."));
    renderNavbar();

    search("Nowhereville");

    expect(await screen.findByText("No matching location found.")).toBeTruthy();
  });

  it("waits for at least two characters before searching", async () => {
    renderNavbar();

    search("P");
    await new Promise((resolve) => setTimeout(resolve, 450));

    expect(searchMock).not.toHaveBeenCalled();
  });
});

describe("Navbar login and logout", () => {
  it("opens the login dialog for a logged-out user", () => {
    renderNavbar({ isLoggedIn: false });

    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Login" })).toBeTruthy();
  });

  it("logs a logged-in user out", async () => {
    logoutMock.mockResolvedValue(undefined);
    const setIsLoggedIn = vi.fn();
    renderNavbar({ isLoggedIn: true, setIsLoggedIn });

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("button", { name: "Login" })).toBeTruthy();
    expect(logoutMock).toHaveBeenCalledOnce();
    expect(setIsLoggedIn).toHaveBeenCalledWith(false);
  });

  it("stays logged in and shows an error when logout fails", async () => {
    logoutMock.mockRejectedValue(new TypeError("Failed to fetch"));
    const setIsLoggedIn = vi.fn();
    renderNavbar({ isLoggedIn: true, setIsLoggedIn });

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(await screen.findByText("Unable to connect to the server.")).toBeTruthy();
    expect(setIsLoggedIn).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
  });

  it("disables the account button while the session check runs", () => {
    renderNavbar({ isLoading: true });

    const button = screen.getByRole("button", { name: "Loading..." });
    expect(button.hasAttribute("disabled")).toBe(true);
  });
});
