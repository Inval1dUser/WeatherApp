import { useState, type MouseEvent } from 'react';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Collapse from '@mui/material/Collapse';
import { Button, Popover, TextField } from '@mui/material';
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SettingsIcon from "@mui/icons-material/Settings";

export default function OptionsPopup() {
  const [popupOpen, setPopupOpen] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);

  const togglePopup = (event: MouseEvent<HTMLButtonElement>) => {
    setPopupOpen(!popupOpen);
    setAnchorEl(event.currentTarget);
  };

  const toggleRange = () => {
    setRangeOpen(!rangeOpen);
  };

  const popupList = (
    <List
      sx={{ width: '200px', bgcolor: 'background.paper' }}
      component="nav"
      aria-labelledby="nested-list-subheader"
    >
      <ListItemButton onClick={toggleRange}>
        <ListItemText primary="Range" />
        {rangeOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
      </ListItemButton>
      <Collapse in={rangeOpen} timeout="auto" unmountOnExit>
        <List component="div" disablePadding>
          <TextField
            id="filled-startDate"
            label="from: mm-dd-yyyy"
            variant="filled"
            />
          <TextField
            id="filled-endDate"
            label="to: mm-dd-yyyy"
            variant="filled"
          />
        </List>
      </Collapse>
    </List>
  );

  return (
    <>
    <Button
      variant="contained"
      size="small"
      onClick={togglePopup}
      sx={{
        position: 'absolute',
        top: 12,
        left: 12,
        zIndex: 1000,
      }}
    >
      <SettingsIcon />
    </Button>
    <Popover
      open={popupOpen}
      anchorEl={anchorEl}
      onClose={() => setPopupOpen(false)}
      slotProps={{
        paper: {
          sx: {
            borderRadius: '8px',
            m: 1
          },
        },
      }}
    >
      {popupList}
    </Popover>
    </>
  );
}