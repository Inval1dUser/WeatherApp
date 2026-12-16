import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import FormControlLabel from "@mui/material/FormControlLabel";
import Popover from "@mui/material/Popover";
import Slider from "@mui/material/Slider";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";

const formatOpacity = (value: number) => `${value}%`;

const LAYER_COLORS = {
  temperature: {
    light: { accent: "#c2410c", highlight: "#ffbc47", badgeText: "#fff" },
    dark: { accent: "#fb923c", highlight: "#ffbc47", badgeText: "#1c1917" },
  },
  cloud: {
    light: { accent: "#52647d", highlight: "#b9c8dc", badgeText: "#fff" },
    dark: { accent: "#94a3b8", highlight: "#cbd5e1", badgeText: "#0f172a" },
  },
  precipitation: {
    light: { accent: "#155fca", highlight: "#51c5ff", badgeText: "#fff" },
    dark: { accent: "#38bdf8", highlight: "#7dd3fc", badgeText: "#082f49" },
  },
  wind: {
    light: { accent: "#00796b", highlight: "#56d9b9", badgeText: "#fff" },
    dark: { accent: "#2dd4bf", highlight: "#5eead4", badgeText: "#042f2e" },
  },
} as const;

type LayerKey = keyof typeof LAYER_COLORS;

interface RadarSwitchProps {
  pending: Record<string, number>;
  temperatureRadarOn: boolean;
  cloudRadarOn: boolean;
  precipitationRadarOn: boolean;
  windRadarOn: boolean;
  tempOpacity: number;
  cloudOpacity: number;
  precipitationOpacity: number;
  windOpacity: number;
  setTempRadarOn: (value: boolean) => void;
  setCloudRadarOn: (value: boolean) => void;
  setPrecipitationRadarOn: (value: boolean) => void;
  setWindRadarOn: (value: boolean) => void;
  setTempOpacity: (value: number) => void;
  setCloudOpacity: (value: number) => void;
  setPrecipitationOpacity: (value: number) => void;
  setWindOpacity: (value: number) => void;
}

export default function RadarSwitch({
  pending,
  temperatureRadarOn,
  tempOpacity,
  cloudRadarOn,
  precipitationRadarOn,
  windRadarOn,
  cloudOpacity,
  precipitationOpacity,
  windOpacity,
  setTempRadarOn,
  setCloudRadarOn,
  setPrecipitationRadarOn,
  setWindRadarOn,
  setTempOpacity,
  setCloudOpacity,
  setPrecipitationOpacity,
  setWindOpacity,
}: RadarSwitchProps) {
  const [open, setOpen] = useState(false);
  const panelSlot = useRef<HTMLDivElement>(null);

  return (
    <>
      <Button
        variant="contained"
        size="small"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        sx={{ pointerEvents: "auto" }}
      >
        Radar
      </Button>

      {/* Fills the remaining space below the Radar button so @container queries measure the map. */}
      <Box
        ref={panelSlot}
        sx={{
          position: "relative",
          flex: 1,
          width: "100%",
          containerType: "size",
          "& .MuiPopover-root": {
            position: "absolute",
            pointerEvents: "auto",
          },
        }}
      />

      <Popover
        open={open}
        container={() => panelSlot.current}
        anchorReference="none"
        disableScrollLock
        elevation={4}
        onClose={() => setOpen(false)}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        slotProps={{
          paper: {
            sx: {
              top: 0,
              right: 0,
              width: "clamp(210px, 190px + 7cqw, 261px)",
              maxWidth: "100%",
              maxHeight: "100%",
              overflowY: "auto",
              overscrollBehavior: "contain",
              scrollbarWidth: "thin",
              border: 1,
              borderColor: "divider",
              fontSize: "clamp(13px, 12.5px + 0.15cqw, 14px)",
              "@container (height < 310px) and (width >= 420px)": {
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                width: "clamp(440px, 56cqw, 500px)",
              },
            },
          },
        }}
      >
        <RadarControl
          label="Temperature"
          layer="temperature"
          loading={(pending["temperature_2m"] ?? 0) > 0}
          enabled={temperatureRadarOn}
          opacity={tempOpacity}
          setEnabled={setTempRadarOn}
          setOpacity={setTempOpacity}
        />
        <RadarControl
          label="Cloud"
          layer="cloud"
          loading={(pending["cloud_cover"] ?? 0) > 0}
          enabled={cloudRadarOn}
          opacity={cloudOpacity}
          setEnabled={setCloudRadarOn}
          setOpacity={setCloudOpacity}
        />
        <RadarControl
          label="Precipitation"
          layer="precipitation"
          loading={(pending["precipitation"] ?? 0) > 0}
          enabled={precipitationRadarOn}
          opacity={precipitationOpacity}
          setEnabled={setPrecipitationRadarOn}
          setOpacity={setPrecipitationOpacity}
        />
        <RadarControl
          label="Wind (10 m)"
          layer="wind"
          loading={(pending["wind_u_component_10m"] ?? 0) > 0}
          enabled={windRadarOn}
          opacity={windOpacity}
          setEnabled={setWindRadarOn}
          setOpacity={setWindOpacity}
        />
      </Popover>
    </>
  );
}

interface RadarControlProps {
  label: string;
  layer: LayerKey;
  loading: boolean;
  enabled: boolean;
  opacity: number;
  setEnabled: (value: boolean) => void;
  setOpacity: (value: number) => void;
}

function RadarControl({
  loading,
  label,
  layer,
  enabled,
  opacity,
  setEnabled,
  setOpacity,
}: RadarControlProps) {
  const palette = LAYER_COLORS[layer];

  return (
    <Box
      sx={[
        {
          "--radar-accent": palette.light.accent,
          "--radar-highlight": palette.light.highlight,
          "--radar-badge-text": palette.light.badgeText,
          "--radar-header-text":
            "color-mix(in srgb, var(--radar-accent) 65%, black)",
        },
        (theme) =>
          theme.applyStyles("dark", {
            "--radar-accent": palette.dark.accent,
            "--radar-highlight": palette.dark.highlight,
            "--radar-badge-text": palette.dark.badgeText,
            "--radar-header-text": "var(--radar-highlight)",
          }),
      ]}
    >
      <Box
        sx={{
          display: "flex",
          padding: "3% 6%",
          color: "var(--radar-header-text)",
          background:
            "linear-gradient(100deg, color-mix(in srgb, var(--radar-highlight) 20%, transparent), color-mix(in srgb, var(--radar-accent) 10%, transparent))",
          borderBottom: "4px solid",
          borderImage:
            "linear-gradient(90deg, var(--radar-highlight), var(--radar-accent)) 1",
          "@container (height < 610px)": {
            padding: "clamp(2px, 1cqh, 6px) 12px",
            borderBottomWidth: "2px",
          },
        }}
      >
        <FormControlLabel
          labelPlacement="start"
          sx={{
            m: 0,
            width: "100%",
            justifyContent: "space-between",
            "& .MuiFormControlLabel-label": {
              fontSize: "inherit",
              fontWeight: 600,
            },
          }}
          control={
            <Switch
              size="small"
              checked={enabled}
              onChange={() => setEnabled(!enabled)}
              sx={{
                "& .MuiSwitch-switchBase.Mui-checked": {
                  color: "var(--radar-accent)",
                  "&:hover": {
                    bgcolor:
                      "color-mix(in srgb, var(--radar-accent) 8%, transparent)",
                  },
                },
                "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                  bgcolor: "var(--radar-accent)",
                },
              }}
            />
          }
          label={
            <span>
              {label}{" "}
              {enabled && loading ? (
                <CircularProgress
                  size={16}
                  thickness={4}
                  color="inherit"
                  aria-label={`Loading ${label}`}
                  sx={{ verticalAlign: "middle" }}
                />
              ) : enabled ? (
                "On"
              ) : (
                "Off"
              )}
            </span>
          }
        />
      </Box>

      <Box
        sx={{
          padding: "2.3% max(22px, 9.2%) 3%",
          opacity: enabled ? 1 : 0.5,
          transition: "opacity 150ms",
          "@container (height < 610px)": {
            display: "grid",
            gridTemplateColumns: "auto minmax(0, 1fr)",
            alignItems: "center",
            gap: "26px",
            minHeight: "clamp(44px, 14cqh, 60px)",
            padding: "0 25px 0 12px",
          },
        }}
      >
        <Typography
          color="text.secondary"
          sx={{
            fontSize: "0.93em",
            fontWeight: 500,
            "@container (height < 610px)": {
              display: "grid",
              justifyItems: "center",
              gap: "2px",
              fontSize: "12px",
              lineHeight: 1.25,
            },
          }}
        >
          Opacity
          <Box
            component="span"
            sx={{
              display: "none",
              bgcolor: "var(--radar-accent)",
              color: "var(--radar-badge-text)",
              borderRadius: "7px",
              fontSize: "12px",
              px: "6px",
              py: "2px",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
              "@container (height < 610px)": {
                display: "block",
              },
            }}
          >
            {formatOpacity(opacity)}
          </Box>
        </Typography>

        <Slider
          size="small"
          disabled={!enabled}
          marks={[
            { value: 0, label: "0%" },
            { value: 50, label: "50%" },
            { value: 100, label: "100%" },
          ]}
          value={opacity}
          onChange={(_, value) => {
            if (typeof value === "number") setOpacity(value);
          }}
          aria-label={`${label} layer opacity`}
          getAriaValueText={formatOpacity}
          valueLabelDisplay={enabled ? "on" : "off"}
          valueLabelFormat={formatOpacity}
          sx={{
            "--radar-halo":
              "color-mix(in srgb, var(--radar-accent) 15%, transparent)",
            display: "block",
            color: "var(--radar-accent)",
            mt: "24px",
            "& .MuiSlider-thumb:hover, & .MuiSlider-thumb.Mui-focusVisible": {
              boxShadow: "0 0 0 8px var(--radar-halo)",
            },
            "& .MuiSlider-thumb.Mui-active": {
              boxShadow: "0 0 0 12px var(--radar-halo)",
            },
            "& .MuiSlider-markLabel": {
              fontSize: "12px",
            },
            "& .MuiSlider-valueLabel": {
              bgcolor: "var(--radar-accent)",
              color: "var(--radar-badge-text)",
              borderRadius: "7px",
              fontSize: "12px",
              px: "6px",
              py: "2px",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
            },
            "@container (height < 610px)": {
              py: "12px",
              mt: 0,
              mb: "14px",
              "& .MuiSlider-valueLabel": {
                display: "none",
              },
              "& .MuiSlider-markLabel": {
                top: "22px",
                fontSize: "11px",
                lineHeight: "14px",
              },
            },
          }}
        />
      </Box>
    </Box>
  );
}