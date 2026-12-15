import { useState } from 'react'
import { Link } from 'react-router'
import type { FormEvent } from 'react'
import { searchLocation } from '../api/client'
import AuthModal from './AuthModal'
import { useLocation } from '../context/LocationContext'
import './Navbar.css'

// An authenticated navbar must receive the parent's logout handler.
type NavbarProps =
  | { isLoggedIn?: false }
  | { isLoggedIn: true; onLogout: () => void }

const Navbar = (props: NavbarProps) => {
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchError, setSearchError] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const { setLocation } = useLocation()
  const isLoggedIn = props.isLoggedIn === true

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const query = searchQuery.trim()
    if (!query) {
      setSearchError('Enter a city or coordinates (latitude, longitude).')
      return
    }

    setIsSearching(true)
    setSearchError('')

    try {
      const coordinates = query.split(',').map((part) => part.trim())
      if (coordinates.length === 2 && coordinates.every(Boolean)) {
        const [lat, lon] = coordinates.map(Number)
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
            setLocation({ lat, lon })
            return
          }
          setSearchError('Coordinates must be valid latitude, longitude values.')
          return
        }
      }

      setLocation(await searchLocation(query))
    } catch (error) {
      setSearchError(
        error instanceof Error ? error.message : 'Location search failed.',
      )
    } finally {
      setIsSearching(false)
    }
  }

  const handleAccountAction = () => {
    if (props.isLoggedIn) {
      props.onLogout()
    } else {
      setIsAuthOpen(true)
    }
  }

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
        <div className="navbar__search-container">
          <form
            className="navbar__search"
            role="search"
            aria-label="Search locations"
            onSubmit={handleSearch}
          >
            <input
              type="search"
              aria-label="Search locations"
              placeholder="City or lat, lon"
              value={searchQuery}
              disabled={isSearching}
              onChange={(event) => {
                setSearchQuery(event.target.value)
                setSearchError('')
              }}
              aria-invalid={Boolean(searchError)}
              aria-describedby={searchError ? 'location-search-error' : undefined}
            />
            <button
              type="submit"
              className="navbar__search-submit"
              aria-label="Search"
              disabled={isSearching}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="navbar__search-icon"
              >
                <circle cx="8.5" cy="8.5" r="5.5" />
                <path d="m13 13 4 4" />
              </svg>
            </button>
          </form>
          {searchError && (
            <p
              id="location-search-error"
              className="navbar__search-error"
              role="alert"
            >
              {searchError}
            </p>
          )}
        </div>
        {/* Authentication is handled by the parent or the separate modal. */}
        <button
          className="navbar__button"
          type="button"
          onClick={handleAccountAction}
        >
          {isLoggedIn ? 'Log out' : 'Login'}
        </button>
      </nav>

      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </header>
  )
}

export default Navbar
