import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";
import AuthModal from "./AuthModal";
import { useAuth } from "../AuthContext";

import "./Navbar.css";

// An authenticated navbar must receive the parent's logout handler.

const Navbar = () => {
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

  return (
    <header className="navbar">
      <Link className="navbar__brand" to="/" aria-label="WeatherApp home">
        WeatherApp
      </Link>

      {/* Keep this placeholder until we decide between news or page links. */}
      <section>
        <span>Breaking News (temp)</span>
      </section>

      <nav className="navbar__actions" aria-label="Main navigation">
        {/* TODO: Connect this search field to location lookup. */}
        <div
          className="navbar__search"
          role="search"
          aria-label="Location search coming soon"
        >
          <input
            type="search"
            aria-label="Search locations"
            placeholder="Location search"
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
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onLoginSuccess={() => {
          setIsLoggedIn(true);
          navigate("/", { replace: true });
        }}
      />
    </header>
  );
};

export default Navbar;
