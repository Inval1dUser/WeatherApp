import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  useLocation as useRouterLocation,
  useNavigate,
} from "react-router";
import type { KeyboardEvent } from "react";
import {
  searchLocations,
  type LocationSearchResult,
} from "../api/openmeteo/Geocoding";
import AuthModal from "./AuthModal";
import { useLocation } from "../providers/LocationContext";
import { useAuth } from "../AuthContext";
import { logout } from "../api/authClient";

import { styled, useColorScheme } from "@mui/material/styles";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import InputBase from "@mui/material/InputBase";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";
import SearchIcon from "@mui/icons-material/Search";
import PendingIcon from "@mui/icons-material/Pending";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import Brightness4Icon from "@mui/icons-material/Brightness4";
import Brightness7Icon from "@mui/icons-material/Brightness7";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Alert from "@mui/material/Alert";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import Paper from "@mui/material/Paper";
import CircularProgress from "@mui/material/CircularProgress";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";

type CoordinateInput =
  | { kind: "place" }
  | { kind: "incomplete" }
  | { kind: "invalid" }
  | { kind: "coordinates"; lat: number; lon: number };

interface LocationSearchState {
  query: string;
  status: "idle" | "loading" | "results" | "selected" | "error";
  results: LocationSearchResult[];
  error?: string;
}

const Search = styled("div")(({ theme }) => ({
  position: "relative",
  borderRadius: theme.shape.borderRadius,
  backgroundColor: "color-mix(in srgb, currentColor 15%, transparent)",
  "&:hover": {
    backgroundColor: "color-mix(in srgb, currentColor 25%, transparent)",
  },
  width: "100%",
}));

const SearchIconWrapper = styled("div")(({ theme }) => ({
  padding: theme.spacing(0, 1.25),
  height: "100%",
  position: "absolute",
  pointerEvents: "none",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
}));

const StyledInputBase = styled(InputBase)(({ theme }) => ({
  color: "inherit",
  width: "100%",
  fontSize: "0.875rem", // 14px (use 0.8125rem for 13px)
  "& .MuiInputBase-input": {
    padding: theme.spacing(0.5, 1, 0.5, 0), // 4px top/bottom instead of 8px
    paddingLeft: `calc(1em + ${theme.spacing(3)})`,
    transition: theme.transitions.create("width"),
    [theme.breakpoints.up("sm")]: {
      width: "16ch",
      "&:focus": {
        width: "22ch",
      },
    },
  },
}));

// Treat numeric comma-separated input as coordinates, but leave place names to geocoding.
function parseCoordinateInput(query: string): CoordinateInput {
  const parts = query.split(",").map((part) => part.trim());
  if (parts.length !== 2) return { kind: "place" };

  const [latText, lonText] = parts;
  const lat = Number(latText);
  const lon = Number(lonText);
  const hasLat = Boolean(latText) && Number.isFinite(lat);
  const hasLon = Boolean(lonText) && Number.isFinite(lon);

  if (!latText || !lonText) {
    return hasLat || hasLon ? { kind: "incomplete" } : { kind: "place" };
  }
  if (!hasLat || !hasLon) return { kind: "place" };
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { kind: "invalid" };
  }

  return { kind: "coordinates", lat, lon };
}

function ThemeToggleButton() {
  const { mode, setMode } = useColorScheme();

  if (!mode) {
    return null;
  }

  return (
    <IconButton
      onClick={() => setMode(mode === "light" ? "dark" : "light")}
      color="inherit"
      aria-label="toggle theme"
    >
      {mode === "dark" ? <Brightness4Icon /> : <Brightness7Icon />}
    </IconButton>
  );
}

export default function Navbar() {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchState, setSearchState] = useState<LocationSearchState>({
    query: "",
    status: "idle",
    results: [],
  });
  const [authError, setAuthError] = useState("");
  const { setLocation } = useLocation();
  const { isLoggedIn, setIsLoggedIn, isLoading } = useAuth();
  const navigate = useNavigate();
  const routerLocation = useRouterLocation();
  const shouldOpenLogin =
    (routerLocation.state as { openLogin?: boolean } | null)?.openLogin ===
    true;

  // ProtectedRoute redirects here with { openLogin: true }; open the form once.
  useEffect(() => {
    if (!shouldOpenLogin || isLoading || isLoggedIn) return;
    setIsAuthOpen(true);
    navigate(routerLocation.pathname, { replace: true, state: null });
  }, [shouldOpenLogin, isLoading, isLoggedIn, navigate, routerLocation.pathname]);

  const query = searchQuery.trim();
  const currentSearchState =
    searchState.query === query
      ? searchState
      : {
          query,
          status: query ? ("loading" as const) : ("idle" as const),
          results: [],
        };

  // Debounce live lookups and ignore responses for text that has since changed.
  useEffect(() => {
    if (!query) return;

    let isCurrentQuery = true;
    const timeout = window.setTimeout(() => {
      if (query.length < 2) {
        setSearchState({ query, status: "idle", results: [] });
        return;
      }

      const coordinateInput = parseCoordinateInput(query);
      if (coordinateInput.kind === "coordinates") {
        setLocation({
          lat: coordinateInput.lat,
          lon: coordinateInput.lon,
        });
        setSearchState({ query, status: "selected", results: [] });
        return;
      }
      if (coordinateInput.kind === "incomplete") {
        setSearchState({
          query,
          status: "error",
          results: [],
          error: "Enter both latitude and longitude values.",
        });
        return;
      }
      if (coordinateInput.kind === "invalid") {
        setSearchState({
          query,
          status: "error",
          results: [],
          error:
            "Coordinates must be within valid latitude and longitude ranges.",
        });
        return;
      }

      setSearchState({ query, status: "loading", results: [] });
      void searchLocations(query)
        .then((results) => {
          if (isCurrentQuery) {
            setSearchState({ query, status: "results", results });
          }
        })
        .catch((error: unknown) => {
          if (isCurrentQuery) {
            setSearchState({
              query,
              status: "error",
              results: [],
              error:
                error instanceof Error
                  ? error.message
                  : "Location search failed.",
            });
          }
        });
    }, 350);

    return () => {
      isCurrentQuery = false;
      window.clearTimeout(timeout);
    };
  }, [query, setLocation]);

  const handleLocationSelect = (result: LocationSearchResult) => {
    setLocation({
      lat: result.latitude,
      lon: result.longitude,
      name: result.admin1 ? `${result.name}, ${result.admin1}` : result.name,
    });
    setSearchState({ query, status: "selected", results: [] });
  };

  // Enter picks the top live result; Escape dismisses the current list.
  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && currentSearchState.results[0]) {
      event.preventDefault();
      handleLocationSelect(currentSearchState.results[0]);
    } else if (event.key === "Escape") {
      setSearchState({ query, status: "selected", results: [] });
    }
  };

  const handleAccountAction = async () => {
    setAuthError("");

    if (!isLoggedIn) {
      setIsAuthOpen(true);
      return;
    }

    try {
      await logout();
      setIsLoggedIn(false);
    } catch {
      setAuthError("Unable to connect to the server.");
    }
  };

  const authLabel = isLoading ? "Loading..." : isLoggedIn ? "Log out" : "Login";

  const showSearchLoading =
    currentSearchState.status === "loading" && query.length >= 2;

  const showSearchError = Boolean(currentSearchState.error);

  const showSearchResults =
    currentSearchState.status === "results" &&
    currentSearchState.results.length > 0;

  const showSearchDropdown =
    showSearchLoading || showSearchError || showSearchResults;

  const dismissSearchResults = () => {
    if (showSearchResults) {
      setSearchState({ query, status: "selected", results: [] });
    }
  };

  return (
    <>
      <AppBar position="static">
        <Toolbar
          disableGutters
          variant="dense"
          sx={{
            flexWrap: { xs: "wrap", sm: "nowrap" },
            gap: 1,
            marginLeft: "1vw",
            marginRight: "1vw",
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

          <Button component={Link} to="/aboutUs" color="inherit" size="small">
            About Us
          </Button>

          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", width: { xs: "100%", sm: "auto" } }}
          >
            <Button
              component={NavLink}
              to="/map"
              color="inherit"
              variant="outlined"
              size="small"
              startIcon={<MapOutlinedIcon />}
              sx={{
                flexShrink: 0,
                borderColor:
                  "color-mix(in srgb, currentColor 35%, transparent)",
                "&:hover": {
                  borderColor: "currentColor",
                  bgcolor: "color-mix(in srgb, currentColor 12%, transparent)",
                },
                '&[aria-current="page"]': {
                  bgcolor: "secondary.main",
                  borderColor: "secondary.main",
                  color: "secondary.contrastText",
                },
              }}
            >
              Map
            </Button>
            <ClickAwayListener onClickAway={dismissSearchResults}>
              <Box
                sx={{
                  position: "relative",
                  flex: { xs: "1 1 0", sm: "0 1 auto" },
                  minWidth: 0,
                }}
              >
                <Search role="search" aria-label="Search locations">
                  <SearchIconWrapper>
                    <SearchIcon />
                  </SearchIconWrapper>
                  <StyledInputBase
                    type="search"
                    placeholder="City or lat, lon"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    inputProps={{
                      "aria-label": "Search locations",
                      "aria-autocomplete": "list",
                      "aria-expanded": showSearchResults,
                      "aria-controls": showSearchResults
                        ? "location-search-results"
                        : undefined,
                      "aria-invalid": showSearchError,
                      "aria-describedby": showSearchError
                        ? "location-search-error"
                        : undefined,
                    }}
                  />
                </Search>

                {showSearchDropdown && (
                  <Paper
                    elevation={4}
                    sx={(theme) => ({
                      position: "absolute",
                      zIndex: theme.zIndex.modal,
                      top: "calc(100% + 6px)",
                      left: { xs: 0, sm: "auto" },
                      right: { xs: "auto", sm: 0 },
                      width: { xs: "100%", sm: 360 },
                      maxWidth: "calc(100vw - 24px)",
                      maxHeight: "min(60vh, 360px)",
                      overflowY: "auto",
                      border: 1,
                      borderColor: "divider",
                    })}
                  >
                    {showSearchLoading && (
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", px: 1.5, py: 1.25 }}
                      >
                        <CircularProgress size={14} />
                        <Typography variant="caption" color="text.secondary">
                          Searching locations...
                        </Typography>
                      </Stack>
                    )}

                    {showSearchError && (
                      <Alert
                        id="location-search-error"
                        severity="error"
                        role="alert"
                        sx={{ py: 0.5 }}
                      >
                        {currentSearchState.error}
                      </Alert>
                    )}

                    {showSearchResults && (
                      <>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{
                            display: "block",
                            px: 1.5,
                            pt: 1,
                            pb: 0.5,
                            fontWeight: 600,
                          }}
                        >
                          Choose a location
                        </Typography>
                        <List id="location-search-results" disablePadding>
                          {currentSearchState.results.map((option, index) => {
                            const details =
                              [option.admin1, option.admin2, option.country]
                                .filter(
                                  (part, idx, parts) =>
                                    Boolean(part) &&
                                    parts.indexOf(part) === idx,
                                )
                                .join(", ") || "Location details unavailable";

                            return (
                              <ListItem
                                key={`${option.name}-${option.latitude}-${option.longitude}`}
                                disablePadding
                                divider={
                                  index < currentSearchState.results.length - 1
                                }
                              >
                                <ListItemButton
                                  component="button"
                                  type="button"
                                  onClick={() => handleLocationSelect(option)}
                                  sx={{
                                    width: "100%",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "flex-start",
                                    textAlign: "left",
                                    py: 1,
                                    px: 1.5,
                                  }}
                                >
                                  <Typography
                                    variant="body2"
                                    sx={{ fontWeight: 600 }}
                                    color="text.primary"
                                  >
                                    {option.name}
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    {details}
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                  >
                                    {option.latitude.toFixed(3)},{" "}
                                    {option.longitude.toFixed(3)}
                                  </Typography>
                                </ListItemButton>
                              </ListItem>
                            );
                          })}
                        </List>
                      </>
                    )}
                  </Paper>
                )}
              </Box>
            </ClickAwayListener>
            <Tooltip title="Toggle light/dark mode">
              <span>
                <ThemeToggleButton />
              </span>
            </Tooltip>
            <Tooltip title={authLabel}>
              <span>
                <IconButton
                  onClick={handleAccountAction}
                  disabled={isLoading}
                  color="inherit"
                  aria-label={authLabel}
                >
                  {isLoading ? (
                    <PendingIcon />
                  ) : isLoggedIn ? (
                    <LogoutIcon />
                  ) : (
                    <LoginIcon />
                  )}
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Toolbar>
      </AppBar>

      {authError && (
        <Alert severity="error" onClose={() => setAuthError("")}>
          {authError}
        </Alert>
      )}

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={() => {
          setIsLoggedIn(true);
          navigate("/", { replace: true });
        }}
      />
    </>
  );
}
