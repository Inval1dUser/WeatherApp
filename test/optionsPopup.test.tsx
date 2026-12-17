// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import OptionsPopup from "../src/components/OptionsPopup";
import { getDefaultRange } from "../src/providers/dateUtils";
import { readState, renderWithProviders, StateProbe } from "./helpers/renderWithProviders";

vi.mock("../src/api/openmeteo/mapboxGeocoding", () => ({
  reverseGeocode: vi.fn(async () => null),
}));

function renderPopup() {
  return renderWithProviders(
    <>
      <OptionsPopup />
      <StateProbe />
    </>,
  );
}

function currentOptions() {
  return readState(screen.getByTestId("state")).options;
}

function openPopup() {
  fireEvent.click(screen.getByRole("button", { name: "Weather options" }));
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe("OptionsPopup", () => {
  it("starts with the next 7 days in Celsius and m/s", () => {
    renderPopup();

    expect(currentOptions()).toEqual({
      ...getDefaultRange(),
      temperatureUnit: "celsius",
      windSpeedUnit: "ms",
      useDefaultRange: true,
    });
  });

  it("applies new units, saves them and closes", async () => {
    renderPopup();
    openPopup();

    fireEvent.change(screen.getByLabelText("Temperature"), {
      target: { value: "fahrenheit" },
    });
    fireEvent.change(screen.getByLabelText("Wind speed"), {
      target: { value: "kn" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(currentOptions()).toMatchObject({
      temperatureUnit: "fahrenheit",
      windSpeedUnit: "kn",
    });
    expect(
      JSON.parse(window.localStorage.getItem("weatherapp.options")!),
    ).toMatchObject({ temperatureUnit: "fahrenheit", windSpeedUnit: "kn" });
    await waitFor(() => expect(screen.queryByRole("button", { name: "Apply" })).toBeNull());
  });

  it("discards changes that aren't applied", async () => {
    renderPopup();
    openPopup();

    fireEvent.change(screen.getByLabelText("Temperature"), {
      target: { value: "fahrenheit" },
    });
    fireEvent.keyDown(screen.getByRole("presentation"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("button", { name: "Apply" })).toBeNull());

    expect(currentOptions().temperatureUnit).toBe("celsius");

    openPopup();
    expect((screen.getByLabelText("Temperature") as HTMLSelectElement).value).toBe("celsius");
  });

  it("returns a saved custom range to the next 7 days", () => {
    window.localStorage.setItem(
      "weatherapp.options",
      JSON.stringify({
        startDate: "2026-01-01",
        endDate: "2026-01-03",
        temperatureUnit: "celsius",
        windSpeedUnit: "ms",
        useDefaultRange: false,
      }),
    );
    renderPopup();
    expect(currentOptions()).toMatchObject({ startDate: "2026-01-01" });

    openPopup();
    fireEvent.click(screen.getByRole("button", { name: "Use next 7 days" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(currentOptions()).toMatchObject({
      ...getDefaultRange(),
      useDefaultRange: true,
    });
  });

  it("uses the default settings when the saved ones are invalid", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.localStorage.setItem(
      "weatherapp.options",
      JSON.stringify({
        startDate: "2026-01-05",
        endDate: "2026-01-01",
        temperatureUnit: "kelvin",
        windSpeedUnit: "ms",
        useDefaultRange: false,
      }),
    );

    renderPopup();

    expect(currentOptions()).toMatchObject({
      ...getDefaultRange(),
      temperatureUnit: "celsius",
    });
    vi.restoreAllMocks();
  });
});
