import { useState, type MouseEvent } from "react";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Collapse from "@mui/material/Collapse";
import { Button, Popover, Stack, TextField } from "@mui/material";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SettingsIcon from "@mui/icons-material/Settings";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";

import {
  isOptions,
  temperatureLabels,
  useOptions,
  windSpeedLabels,
} from "../providers/OptionContext";
import { getDefaultRange } from "../providers/dateUtils";

interface OptionDraft {
  startDate: string;
  endDate: string;
  temperatureUnit: string;
  windSpeedUnit: string;
  useDefaultRange: boolean;
}

export default function OptionsPopup() {
  const [rangeOpen, setRangeOpen] = useState(true);
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);

  const { options, setOptions } = useOptions();

  const [draft, setDraft] = useState<OptionDraft>(options);
  const { startDate, endDate } = draft.useDefaultRange
    ? getDefaultRange()
    : draft;

  const openPopup = (event: MouseEvent<HTMLButtonElement>) => {
    setDraft(options);
    setAnchorEl(event.currentTarget);
  };

  const toggleRange = () => {
    setRangeOpen(!rangeOpen);
  };

  const isInvalidRange =
    startDate !== "" && endDate !== "" && endDate < startDate;

  const nextOptions = { ...draft, startDate, endDate };
  const handleApply = () => {
    if (!isOptions(nextOptions)) return;
    setOptions(nextOptions);
    setAnchorEl(null);
  };
  const popupList = (
    <List component="div" sx={{ width: 280, maxWidth: "100%" }}>
      <ListItemButton onClick={toggleRange} aria-expanded={rangeOpen}>
        <ListItemText primary="Range" />
        {rangeOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
      </ListItemButton>
      <Collapse in={rangeOpen} timeout="auto" unmountOnExit>
        <Stack spacing={1.5} sx={{ px: 2, pt: 1 }}>
          <DatePicker
            label="Start Date"
            value={startDate ? dayjs(startDate) : null}
            onChange={(newValue) => {
              setDraft({
                ...nextOptions,
                startDate: newValue?.isValid()
                  ? newValue.format("YYYY-MM-DD")
                  : "",
                useDefaultRange: false,
              });
            }}
            slotProps={{ textField: { variant: "filled" } }}
          />
          <DatePicker
            label="End Date"
            value={endDate ? dayjs(endDate) : null}
            onChange={(newValue) => {
              setDraft({
                ...nextOptions,
                endDate: newValue?.isValid()
                  ? newValue.format("YYYY-MM-DD")
                  : "",
                useDefaultRange: false,
              });
            }}
            slotProps={{
              textField: {
                variant: "filled",
                helperText: isInvalidRange
                  ? "End date cannot be earlier than start date."
                  : "",
                error: isInvalidRange,
              },
            }}
          />
          <Button
            size="small"
            onClick={() => setDraft({ ...draft, useDefaultRange: true })}
          >
            Use next 7 days
          </Button>
        </Stack>
      </Collapse>
      <Stack spacing={2} sx={{ p: 2, pb: 1 }}>
        <TextField
          select
          label="Temperature"
          size="small"
          value={draft.temperatureUnit}
          onChange={(event) =>
            setDraft({ ...draft, temperatureUnit: event.target.value })
          }
          slotProps={{ select: { native: true } }}
        >
          {Object.entries(temperatureLabels).map(([unit, label]) => (
            <option key={unit} value={unit}>
              {label}
            </option>
          ))}
        </TextField>
        <TextField
          select
          label="Wind speed"
          size="small"
          value={draft.windSpeedUnit}
          onChange={(event) =>
            setDraft({ ...draft, windSpeedUnit: event.target.value })
          }
          slotProps={{ select: { native: true } }}
        >
          {Object.entries(windSpeedLabels).map(([unit, label]) => (
            <option key={unit} value={unit}>
              {label}
            </option>
          ))}
        </TextField>
        <Button
          variant="contained"
          disabled={!isOptions(nextOptions)}
          onClick={handleApply}
        >
          Apply
        </Button>
      </Stack>
    </List>
  );

  return (
    <>
      <Button
        variant="contained"
        aria-label="Weather options"
        aria-expanded={Boolean(anchorEl)}
        onClick={openPopup}
        sx={{
          position: "absolute",
          top: "clamp(8px, 1.6vmin, 16px)",
          left: "clamp(8px, 1.6vmin, 16px)",
          zIndex: 2,
        }}
      >
        <SettingsIcon />
      </Button>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        slotProps={{
          paper: {
            sx: {
              borderRadius: "8px",
              m: 1,
            },
          },
        }}
      >
        <LocalizationProvider dateAdapter={AdapterDayjs}>
          {popupList}
        </LocalizationProvider>
      </Popover>
    </>
  );
}
