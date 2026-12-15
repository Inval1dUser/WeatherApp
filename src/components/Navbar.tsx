import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";
import AuthModal from "./AuthModal";
import { useAuth } from "../AuthContext";
import { styled, alpha, type Theme } from '@mui/material/styles';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import InputBase from '@mui/material/InputBase';
import SearchIcon from '@mui/icons-material/Search';
import PendingIcon from '@mui/icons-material/Pending';
import LoginIcon from '@mui/icons-material/Login';
import LogoutIcon from '@mui/icons-material/Logout';
import Container from "@mui/material/Container";
import { Button, IconButton, Stack, Tooltip } from "@mui/material";

const Search = styled('div')(({ theme }) => ({
  position: 'relative',
  borderRadius: theme.shape.borderRadius,
  backgroundColor: alpha(theme.palette.common.white, 0.15),
  '&:hover': {
    backgroundColor: alpha(theme.palette.common.white, 0.25),
  },
  flex: '1 1 0',
  minWidth: 0,
  [theme.breakpoints.up('sm')]: {
    marginLeft: theme.spacing(1),
    width: 'auto',
  },
}));

const SearchIconWrapper = styled('div')(({ theme }) => ({
  padding: theme.spacing(0, 2),
  height: '100%',
  position: 'absolute',
  pointerEvents: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
}));

const StyledInputBase = styled(InputBase)(({ theme }) => ({
  color: 'inherit',
  width: '100%',
  '& .MuiInputBase-input': {
    padding: theme.spacing(1, 1, 1, 0),
    // vertical padding + font size from searchIcon
    paddingLeft: `calc(1em + ${theme.spacing(4)})`,
    transition: theme.transitions.create('width'),
    [theme.breakpoints.up('sm')]: {
      width: '12ch',
      '&:focus': {
        width: '20ch',
      },
    },
  },
}));

export default function Navbar() {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authError, setAuthError] = useState("");

  const { isLoggedIn, setIsLoggedIn, isLoading } = useAuth();

  const navigate = useNavigate();

  const handleAccountAction = async () => {
    setAuthError("");

    if (!isLoggedIn) {
      setIsAuthOpen(true);
      return;
    }

    try {
      const res = await fetch("/api/logout", {
        method: "POST",
      });

      if (res.ok) {
        setIsLoggedIn(false);
      } else {
        setAuthError("Logout failed.");
      }
    } catch {
      setAuthError("Unable to connect to the server.");
    }
  };

  const authLabel = isLoading ? "Loading..." : isLoggedIn ? "Log out" : "Login";

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Container maxWidth="xl">
          <Toolbar
            disableGutters
            sx={{
              flexWrap: { xs: "wrap", sm: "nowrap" },
              gap: 1,
              py: { xs: 1, sm: 0 },
            }}
          >
            <Box
              component={Link}
              to="/"
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                color: "inherit",
                textDecoration: "none",
              }}
            >
              <MapOutlinedIcon />
              <Typography variant="h6" noWrap>
                WeatherApp
              </Typography>
            </Box>

            {/* Spacer */}
            <Box sx={{ flexGrow: 1 }} />

            <Stack
              direction="row"
              spacing={1}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              <Button
                component={NavLink}
                to="/map"
                color="inherit"
                variant="outlined"
                size="small"
                startIcon={<MapOutlinedIcon />}
                sx={(theme: Theme) => ({
                  flexShrink: 0,
                  borderColor: alpha(theme.palette.common.white, 0.35),
                  "&:hover": {
                    borderColor: theme.palette.common.white,
                    bgcolor: alpha(theme.palette.common.white, 0.12),
                  },
                  '&[aria-current="page"]': {
                    bgcolor: theme.palette.secondary.main,
                    borderColor: theme.palette.secondary.main,
                    color: theme.palette.secondary.contrastText,
                  },
                })}
              >
                Map
              </Button>
              <Search>
                <SearchIconWrapper>
                  <SearchIcon />
                </SearchIconWrapper>
                <StyledInputBase
                  placeholder="Search…"
                  inputProps={{ 'aria-label': 'Search locations' }}
                />
              </Search>
              <Tooltip title={authLabel}>
                <IconButton
                  onClick={handleAccountAction}
                  disabled={isLoading}
                  color= "inherit"
                >
                  {
                    isLoading
                    ? <PendingIcon />
                    : isLoggedIn
                      ? <LogoutIcon />
                      : <LoginIcon />
                  }
                </IconButton>
              </Tooltip>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={() => {
          setIsLoggedIn(true);
          navigate("/", { replace: true });
        }}
      />
    </Box>
  );
}
