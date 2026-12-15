import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";
import type { KeyboardEvent } from "react";
import {
  searchLocations,
  type LocationSearchResult,
} from "../api/openmeteo/Geocoding";
import AuthModal from "./AuthModal";
import { useLocation } from "../providers/LocationContext";
import { useAuth } from "../AuthContext";
import { styled, alpha, type Theme } from "@mui/material/styles";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import InputBase from "@mui/material/InputBase";
import SearchIcon from "@mui/icons-material/Search";
import PendingIcon from "@mui/icons-material/Pending";
import LoginIcon from "@mui/icons-material/Login";
import LogoutIcon from "@mui/icons-material/Logout";
import Container from "@mui/material/Container";
import { Button, IconButton, Stack, Tooltip } from "@mui/material";

import "./Navbar.css";

const Search = styled("div")(({ theme }) => ({
  position: "relative",
  borderRadius: theme.shape.borderRadius,
  backgroundColor: alpha(theme.palette.common.white, 0.15),
  "&:hover": {
    backgroundColor: alpha(theme.palette.common.white, 0.25),
  },
  flex: "1 1 0",
  minWidth: 0,
  [theme.breakpoints.up("sm")]: {
    marginLeft: theme.spacing(1),
    width: "auto",
  },
}));

const SearchIconWrapper = styled("div")(({ theme }) => ({
  padding: theme.spacing(0, 2),
  height: "100%",
  position: "absolute",
  pointerEvents: "none",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
}));

type CoordinateInput =
  | { kind: "place" }
  | { kind: "incomplete" }
  | { kind: "invalid" }
  | { kind: "coordinates"; lat: number; lon: number };

type AccountState =
  | { status: "idle" | "login" }
  | { status: "error"; message: string };

interface LocationSearchState {
  query: string;
  status: "idle" | "loading" | "results" | "selected" | "error";
  results: LocationSearchResult[];
  error?: string;
}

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

const StyledInputBase = styled(InputBase)(({ theme }) => ({
  color: "inherit",
  width: "100%",
  "& .MuiInputBase-input": {
    padding: theme.spacing(1, 1, 1, 0),
    // vertical padding + font size from searchIcon
    paddingLeft: `calc(1em + ${theme.spacing(4)})`,
    transition: theme.transitions.create("width"),
    [theme.breakpoints.up("sm")]: {
      width: "12ch",
      "&:focus": {
        width: "20ch",
      },
    },
  },
}));

export default function Navbar() {
  const [account, setAccount] = useState<AccountState>({ status: "idle" });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchState, setSearchState] = useState<LocationSearchState>({
    query: "",
    status: "idle",
    results: [],
  });
  const { setLocation } = useLocation();
  const { isLoggedIn, setIsLoggedIn, isLoading } = useAuth();
  const navigate = useNavigate();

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
    setLocation({ lat: result.latitude, lon: result.longitude });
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
    if (!isLoggedIn) {
      setAccount({ status: "login" });
      return;
    }

    setAccount({ status: "idle" });
    try {
      const res = await fetch("/api/logout", {
        method: "POST",
      });

      if (res.ok) {
        setIsLoggedIn(false);
      } else {
        setAccount({ status: "error", message: "Logout failed." });
      }
    } catch {
      setAccount({
        status: "error",
        message: "Unable to connect to the server.",
      });
    }
  };

  const authLabel = isLoading ? "Loading..." : isLoggedIn ? "Log out" : "Login";

  return (
    <>
      <AppBar position="relative">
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

            <Button component={Link} to="/aboutUs" color="inherit">
              About Us
            </Button>
            <Box sx={{ flexGrow: 1 }} />

            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", width: { xs: "100%", sm: "auto" } }}
            >
              {!isLoading && isLoggedIn && (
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
              )}
              <Box sx={{ position: "relative", flex: 1, minWidth: 0 }}>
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
                      "aria-expanded": currentSearchState.results.length > 0,
                      "aria-controls":
                        currentSearchState.results.length > 0
                          ? "location-search-results"
                          : undefined,
                      "aria-invalid": Boolean(currentSearchState.error),
                      "aria-describedby": currentSearchState.error
                        ? "location-search-error"
                        : undefined,
                    }}
                  />
                </Search>
                {currentSearchState.status === "loading" &&
                  query.length >= 2 && (
                    <p
                      className="navbar__search-status"
                      role="status"
                      style={{ color: "inherit" }}
                    >
                      Searching locations...
                    </p>
                  )}
                {currentSearchState.error && (
                  <p
                    id="location-search-error"
                    className="navbar__search-error"
                    role="alert"
                  >
                    {currentSearchState.error}
                  </p>
                )}
                {currentSearchState.status === "results" &&
                  currentSearchState.results.length > 0 && (
                    <Box
                      className="navbar__search-results"
                      sx={{ maxWidth: { xs: "100%", sm: "none" } }}
                    >
                      <p className="navbar__search-results-heading">
                        Choose a location
                      </p>
                      <ul id="location-search-results">
                        {currentSearchState.results.map((option) => (
                          <li
                            key={`${option.name}-${option.latitude}-${option.longitude}`}
                          >
                            <button
                              type="button"
                              onClick={() => handleLocationSelect(option)}
                            >
                              <span className="navbar__search-result-name">
                                {option.name}
                              </span>
                              <span className="navbar__search-result-detail">
                                {[option.admin1, option.admin2, option.country]
                                  .filter(
                                    (part, index, parts) =>
                                      Boolean(part) &&
                                      parts.indexOf(part) === index,
                                  )
                                  .join(", ") || "Location details unavailable"}
                              </span>
                              <span className="navbar__search-result-coordinates">
                                {option.latitude.toFixed(3)},{" "}
                                {option.longitude.toFixed(3)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </Box>
                  )}
              </Box>
              <Tooltip title={authLabel}>
                <span>
                  <IconButton
                    aria-label={authLabel}
                    onClick={handleAccountAction}
                    disabled={isLoading}
                    color="inherit"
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
        </Container>
      </AppBar>
      <AuthModal
        isOpen={account.status === "login"}
        onClose={() => setAccount({ status: "idle" })}
        onLoginSuccess={() => {
          setIsLoggedIn(true);
          navigate("/", { replace: true });
        }}
      />
      {account.status === "error" && (
        <p className="navbar__auth-error" role="alert">
          {account.message}
        </p>
      )}
    </>
  );
}
