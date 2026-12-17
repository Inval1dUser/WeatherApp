// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import type { ComponentProps } from "react";
import RadarSwitch from "../src/components/RadarSwitch";
import theme from "../src/providers/theme";
import "./helpers/renderWithProviders";

type Props = ComponentProps<typeof RadarSwitch>;

function renderRadar(overrides: Partial<Props> = {}) {
  const props: Props = {
    pending: {},
    temperatureRadarOn: false,
    cloudRadarOn: false,
    precipitationRadarOn: false,
    windRadarOn: false,
    tempOpacity: 60,
    cloudOpacity: 60,
    precipitationOpacity: 60,
    windOpacity: 60,
    setTempRadarOn: vi.fn(),
    setCloudRadarOn: vi.fn(),
    setPrecipitationRadarOn: vi.fn(),
    setWindRadarOn: vi.fn(),
    setTempOpacity: vi.fn(),
    setCloudOpacity: vi.fn(),
    setPrecipitationOpacity: vi.fn(),
    setWindOpacity: vi.fn(),
    ...overrides,
  };
  render(
    <ThemeProvider theme={theme}>
      <RadarSwitch {...props} />
    </ThemeProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Radar" }));
  return props;
}

afterEach(() => {
  cleanup();
});

describe("RadarSwitch", () => {
  it("opens a panel with a switch for each weather layer", () => {
    renderRadar();

    for (const layer of ["Temperature", "Cloud", "Precipitation", "Wind (10 m)"]) {
      expect(screen.getByText(`${layer} Off`)).toBeTruthy();
    }
    expect(screen.getByRole("button", { name: "Radar" }).getAttribute("aria-expanded")).toBe(
      "true",
    );
  });

  it("turns a layer on", () => {
    const props = renderRadar();

    fireEvent.click(screen.getByLabelText("Precipitation Off"));

    expect(props.setPrecipitationRadarOn).toHaveBeenCalledWith(true);
    expect(props.setTempRadarOn).not.toHaveBeenCalled();
  });

  it("turns a layer off", () => {
    const props = renderRadar({ windRadarOn: true });

    fireEvent.click(screen.getByLabelText("Wind (10 m) On"));

    expect(props.setWindRadarOn).toHaveBeenCalledWith(false);
  });

  it("changes a layer's opacity only while the layer is on", () => {
    const props = renderRadar({ cloudRadarOn: true, cloudOpacity: 60 });

    const cloudSlider = screen.getByRole("slider", { name: "Cloud layer opacity" });
    fireEvent.keyDown(cloudSlider, { key: "ArrowRight" });
    expect(props.setCloudOpacity).toHaveBeenCalledWith(61);

    const tempSlider = screen.getByRole("slider", { name: "Temperature layer opacity" });
    expect(tempSlider.hasAttribute("disabled")).toBe(true);
  });

  it("shows a spinner while an enabled layer is loading", () => {
    renderRadar({ temperatureRadarOn: true, pending: { temperature_2m: 2, cloud_cover: 1 } });

    expect(screen.getByRole("progressbar", { name: "Loading Temperature" })).toBeTruthy();
    // Cloud is loading but switched off, so it shows "Off" rather than a spinner.
    expect(screen.queryByRole("progressbar", { name: "Loading Cloud" })).toBeNull();
    expect(screen.getByText("Cloud Off")).toBeTruthy();
  });
});
