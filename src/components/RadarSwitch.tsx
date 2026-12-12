import { useState } from "react";

//MUI component
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import Button from "@mui/material/Button";
import Popover from "@mui/material/Popover";

export default function RadarSwitch() {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [temperatureRadarOn, setRadarOn] = useState(false);
  const [opacity, setOpacity] = useState(60);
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
      >
        <Box sx={{ width: 300, p: 3 }}>
          <FormControlLabel
            control={
              <Switch
                checked={temperatureRadarOn}
                onChange={() => setRadarOn(!temperatureRadarOn)}
              />
            }
            label={temperatureRadarOn ? "Temperature On" : "Temperature Off"}
            color="primary"
          />
          <>opacity: {opacity}</>
          <Slider
            value={opacity}
            onChange={(_, value) => setOpacity(value as number)}
            aria-label="Default"
            valueLabelDisplay="off"
          />
        </Box>
      </Popover>
    </div>
  );
}
