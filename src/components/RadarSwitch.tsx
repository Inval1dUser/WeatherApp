import { useRef, useState } from "react";
import "./RadarSwitch.css";

//MUI component
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import Button from "@mui/material/Button";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";

const formatOpacity = (value: number) => `${value}%`;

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
        aria-expanded={open}
        sx={{ pointerEvents: "auto" }}
        onClick={() => setOpen(true)}
      >
        Radar
      </Button>

      {/* Keep the popover in the space left below the button on either map. */}
      <div className="radar-panel-slot" ref={panelSlot} />
      <Popover
        open={open}
        container={() => panelSlot.current}
        anchorReference="none"
        disableScrollLock
        onClose={() => setOpen(false)}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        slotProps={{ paper: { className: "radar-panel" } }}
      >
        <RadarControl
          label="Temperature"
          layer="temperature"
          loading={pending["temperature_2m"] > 0}
          enabled={temperatureRadarOn}
          opacity={tempOpacity}
          setEnabled={setTempRadarOn}
          setOpacity={setTempOpacity}
        />
        <RadarControl
          label="Cloud"
          layer="cloud"
          loading={pending["cloud_cover"] > 0}
          enabled={cloudRadarOn}
          opacity={cloudOpacity}
          setEnabled={setCloudRadarOn}
          setOpacity={setCloudOpacity}
        />
        <RadarControl
          label="Precipitation"
          layer="precipitation"
          loading={pending["precipitation"] > 0}
          enabled={precipitationRadarOn}
          opacity={precipitationOpacity}
          setEnabled={setPrecipitationRadarOn}
          setOpacity={setPrecipitationOpacity}
        />
        <RadarControl
          label="Wind (10 m)"
          layer="wind"
          loading={pending["wind_u_component_10m"] > 0}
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
  layer: "temperature" | "cloud" | "precipitation" | "wind";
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
  return (
    <div className={`radar-control radar-control--${layer}`}>
      <Box className="radar-control__header">
        <FormControlLabel
          labelPlacement="start"
          control={
            <Switch
              size="small"
              checked={enabled}
              onChange={() => setEnabled(!enabled)}
            />
          }
          label={
            <span>
              {label}{" "}
              {enabled && loading ? (
                <CircularProgress
                  size={18}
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

      <Box className="radar-control__opacity">
        <Typography>
          Opacity
          <span className="radar-control__value">{formatOpacity(opacity)}</span>
        </Typography>
        <Slider
          size="small"
          marks={[
            { value: 0, label: "0%" },
            { value: 50, label: "50%" },
            { value: 100, label: "100%" },
          ]}
          value={opacity}
          onChange={(_, value) => setOpacity(value)}
          aria-label={`${label} layer opacity`}
          getAriaValueText={formatOpacity}
          valueLabelDisplay="on"
          valueLabelFormat={formatOpacity}
        />
      </Box>
    </div>
  );
}
