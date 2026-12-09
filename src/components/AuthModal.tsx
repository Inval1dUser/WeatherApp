import { useEffect, useRef, useState } from 'react'
import './AuthModal.css'

type AuthMode = 'login' | 'register'

type AuthModalProps = {
  isOpen: boolean
  onClose: () => void
}

const AuthModal = ({ isOpen, onClose }: AuthModalProps) => {
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const dialogRef = useRef<HTMLDialogElement>(null)

  // Keep the native dialog in sync with the open state controlled by Navbar.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isOpen && dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  const handleClose = () => {
    // Reopen in login mode even if the dialog was closed from registration.
    setAuthMode('login')
    onClose()
  }

  return (
    <dialog
      className="auth-modal"
      ref={dialogRef}
      aria-labelledby="auth-modal-title"
      onClose={handleClose}
    >
      <div className="auth-modal__header">
        <h2 id="auth-modal-title">
          {authMode === 'login' ? 'Login' : 'Register'}
        </h2>
        <button
          className="auth-modal__close"
          type="button"
          aria-label="Close"
          onClick={() => dialogRef.current?.close()}
        >
          &times;
        </button>
      </div>

      <div className="auth-modal__tabs" aria-label="Account options">
        <button
          className={authMode === 'login' ? 'is-selected' : ''}
          type="button"
          aria-pressed={authMode === 'login'}
          onClick={() => setAuthMode('login')}
        >
          Login
        </button>
        <button
          className={authMode === 'register' ? 'is-selected' : ''}
          type="button"
          aria-pressed={authMode === 'register'}
          onClick={() => setAuthMode('register')}
        >
          Register
        </button>
      </div>

      <div className="auth-modal__fields">
        <label>
          Email
          <input type="email" autoComplete="email" />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={
              authMode === 'login' ? 'current-password' : 'new-password'
            }
          />
        </label>
        {authMode === 'register' && (
          <label>
            Confirm password
            <input type="password" autoComplete="new-password" />
          </label>
        )}
      </div>

      {/* Enable submission once authentication is implemented. */}
      <button className="auth-modal__submit" type="button" disabled>
        {authMode === 'login' ? 'Login' : 'Create account'}
      </button>
    </dialog>
  )
}

export default AuthModal
