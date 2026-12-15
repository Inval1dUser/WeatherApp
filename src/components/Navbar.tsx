import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";
import type { KeyboardEvent } from "react";
import {
  searchLocations,
  type LocationSearchResult,
} from "../api/openmeteo/Geocoding";
import AuthModal from "./AuthModal";
import { useLocation } from "../context/LocationContext";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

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

const Navbar = () => {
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
      setAccount({ status: "error", message: "Unable to connect to the server." });
    }
  };

  return (
    <header className="navbar">
      <Link className="navbar__brand" to="/" aria-label="WeatherApp home">
        WeatherApp
      </Link>

      {/* Keep this placeholder until we decide between news or page links. */}
      <section>
        <span>
          <Link to="/aboutUs">About Us</Link>
        </span>
      </section>

      <nav className="navbar__actions" aria-label="Main navigation">
        <div className="navbar__search-container">
          <div
            className="navbar__search"
            role="search"
            aria-label="Search locations"
          >
            <input
              type="search"
              aria-label="Search locations"
              placeholder="City or lat, lon"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={handleSearchKeyDown}
              aria-autocomplete="list"
              aria-expanded={currentSearchState.results.length > 0}
              aria-controls={
                currentSearchState.results.length > 0
                  ? "location-search-results"
                  : undefined
              }
              aria-invalid={Boolean(currentSearchState.error)}
              aria-describedby={
                currentSearchState.error ? "location-search-error" : undefined
              }
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="navbar__search-icon"
            >
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="m13 13 4 4" />
            </svg>
          </div>
          {currentSearchState.status === "loading" && query.length >= 2 && (
            <p className="navbar__search-status" role="status">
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
              <div className="navbar__search-results">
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
                                Boolean(part) && parts.indexOf(part) === index,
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
              </div>
            )}
        </div>
        {!isLoading && isLoggedIn && (
          <NavLink className="navbar__button navbar__map" to="/map">
            <MapOutlinedIcon />
            Map
          </NavLink>
        )}
        <button
          className="navbar__button"
          type="button"
          onClick={handleAccountAction}
          disabled={isLoading}
        >
          {isLoading ? "Loading..." : isLoggedIn ? "Log out" : "Login"}
        </button>
      </nav>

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
    </header>
  );
};

export default Navbar;
