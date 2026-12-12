import { useState } from "react";

//MUI component
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import Button from "@mui/material/Button";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";
import "./RadarSwitch.css";

const formatOpacity = (value: number) => `${value}%`;

interface RadarSwitchProps {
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
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  return (
    <div>
      <Button
        variant="contained"
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        Radar
      </Button>

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        slotProps={{ paper: { className: "radar-panel" } }}
      >
        <RadarControl
          label="Temperature"
          layer="temperature"
          enabled={temperatureRadarOn}
          opacity={tempOpacity}
          setEnabled={setTempRadarOn}
          setOpacity={setTempOpacity}
        />
        <RadarControl
          label="Cloud"
          layer="cloud"
          enabled={cloudRadarOn}
          opacity={cloudOpacity}
          setEnabled={setCloudRadarOn}
          setOpacity={setCloudOpacity}
        />
        <RadarControl
          label="Precipitation"
          layer="precipitation"
          enabled={precipitationRadarOn}
          opacity={precipitationOpacity}
          setEnabled={setPrecipitationRadarOn}
          setOpacity={setPrecipitationOpacity}
        />
        <RadarControl
          label="Wind (10 m)"
          layer="wind"
          enabled={windRadarOn}
          opacity={windOpacity}
          setEnabled={setWindRadarOn}
          setOpacity={setWindOpacity}
        />
      </Popover>
    </div>
  );
}

interface RadarControlProps {
  label: string;
  layer: "temperature" | "cloud" | "precipitation" | "wind";
  enabled: boolean;
  opacity: number;
  setEnabled: (value: boolean) => void;
  setOpacity: (value: number) => void;
}

function RadarControl({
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
          label={`${label} ${enabled ? "On" : "Off"}`}
        />
      </Box>

      <Box className="radar-control__opacity">
        <Typography>Opacity</Typography>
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
