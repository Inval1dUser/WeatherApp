import { useState } from 'react'
import { Link } from 'react-router'
import AuthModal from './AuthModal'
import './Navbar.css'

// An authenticated navbar must receive the parent's logout handler.
type NavbarProps =
  | { isLoggedIn?: false }
  | { isLoggedIn: true; onLogout: () => void }

const Navbar = (props: NavbarProps) => {
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const isLoggedIn = props.isLoggedIn === true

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
