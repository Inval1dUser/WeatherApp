import { useState } from "react";

//MUI component
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import Box from "@mui/material/Box";
import Slider from "@mui/material/Slider";
import Button from "@mui/material/Button";
import Popover from "@mui/material/Popover";
import Typography from "@mui/material/Typography";

const formatOpacity = (value: number) => `${value}%`;

interface RadarSwitchProps {
  temperatureRadarOn: boolean;
  cloudRadarOn: boolean;
  tempOpacity: number;
  cloudOpacity: number;
  setTempRadarOn: (value: boolean) => void;
  setCloudRadarOn: (value: boolean) => void;
  setTempOpacity: (value: number) => void;
  setCloudOpacity: (value: number) => void;
}

export default function RadarSwitch({
  temperatureRadarOn,
  tempOpacity,
  cloudRadarOn,
  cloudOpacity,
  setTempRadarOn,
  setCloudRadarOn,
  setTempOpacity,
  setCloudOpacity,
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
        slotProps={{
          paper: {
            sx: {
              width: "clamp(200px, 180px + 6vw, 261px)",
              borderRadius: "clamp(14px, 12px + 0.45vw, 18px)",
              fontSize: "clamp(13px, 12.5px + 0.12vw, 14px)",
              mt: 1,
              boxShadow: "0 6px 24px rgba(20, 42, 56, 0.18)",
            },
          },
        }}
      >
        <Box
          sx={{
            px: "6%",
            py: "3%",
            background: "linear-gradient(100deg, #e1f8ec, #fff6db, #ffe5e3)",
            color: "#193832",
          }}
        >
          <FormControlLabel
            labelPlacement="start"
            sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
            slotProps={{
              typography: { sx: { fontSize: "inherit", fontWeight: 600 } },
            }}
            control={
              <Switch
                size="small"
                color="success"
                checked={temperatureRadarOn}
                onChange={() => setTempRadarOn(!temperatureRadarOn)}
              />
            }
            label={temperatureRadarOn ? "Temperature On" : "Temperature Off"}
          />
        </Box>

        <Box
          aria-hidden
          sx={{
            height: 4,
            background:
              "linear-gradient(90deg, #16a66b, #a3d443, #ffcc48, #ff883d, #e43840)",
          }}
        />

        <Box sx={{ px: "max(22px, 9.2%)", pt: "2.3%", pb: "3%" }}>
          <Typography
            sx={{
              fontSize: "0.93em",
              fontWeight: 500,
              color: "text.secondary",
            }}
          >
            Opacity
          </Typography>
          <Slider
            size="small"
            marks={[
              { value: 0, label: "0%" },
              { value: 50, label: "50%" },
              { value: 100, label: "100%" },
            ]}
            value={tempOpacity}
            onChange={(_, value) => setTempOpacity(value as number)}
            aria-label="Temperature layer opacity"
            getAriaValueText={formatOpacity}
            valueLabelDisplay="on"
            valueLabelFormat={formatOpacity}
            sx={{
              display: "block",
              mt: 3,
              "& .MuiSlider-markLabel": { fontSize: 12 },
              "& .MuiSlider-valueLabel": {
                bgcolor: "#193832",
                color: "#fff",
                borderRadius: "7px",
                fontSize: 12,
                px: 0.75,
                py: 0.25,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              },
            }}
          />
        </Box>
        <Box
          sx={{
            px: "6%",
            py: "3%",
            background: "linear-gradient(100deg, #e1f8ec, #fff6db, #ffe5e3)",
            color: "#193832",
          }}
        >
          <FormControlLabel
            labelPlacement="start"
            sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
            slotProps={{
              typography: { sx: { fontSize: "inherit", fontWeight: 600 } },
            }}
            control={
              <Switch
                size="small"
                color="success"
                checked={cloudRadarOn}
                onChange={() => setCloudRadarOn(!cloudRadarOn)}
              />
            }
            label={cloudRadarOn ? "Cloud On" : "Cloud Off"}
          />
        </Box>
        <Box
          aria-hidden
          sx={{
            height: 4,
            background:
              "linear-gradient(90deg, #16a66b, #a3d443, #ffcc48, #ff883d, #e43840)",
          }}
        />

        <Box sx={{ px: "max(22px, 9.2%)", pt: "2.3%", pb: "3%" }}>
          <Typography
            sx={{
              fontSize: "0.93em",
              fontWeight: 500,
              color: "text.secondary",
            }}
          >
            Opacity
          </Typography>
          <Slider
            size="small"
            marks={[
              { value: 0, label: "0%" },
              { value: 50, label: "50%" },
              { value: 100, label: "100%" },
            ]}
            value={cloudOpacity}
            onChange={(_, value) => setCloudOpacity(value as number)}
            aria-label="Temperature layer opacity"
            getAriaValueText={formatOpacity}
            valueLabelDisplay="on"
            valueLabelFormat={formatOpacity}
            sx={{
              display: "block",
              mt: 3,
              "& .MuiSlider-markLabel": { fontSize: 12 },
              "& .MuiSlider-valueLabel": {
                bgcolor: "#193832",
                color: "#fff",
                borderRadius: "7px",
                fontSize: 12,
                px: 0.75,
                py: 0.25,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              },
            }}
          />
        </Box>
      </Popover>
    </div>
  );
}
