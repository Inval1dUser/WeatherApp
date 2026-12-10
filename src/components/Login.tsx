import { useState } from 'react'
import type { SubmitEvent } from 'react'

export default function Login() {
  const [message, setMessage] = useState('')

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage('Login is not connected yet.')
  }

  return (
    <form onSubmit={handleSubmit} onChange={() => setMessage('')}>
      <div className="auth-modal__fields">
        <label>
          Username
          <input name="username" type="text" autoComplete="username" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {message && <p role="status">{message}</p>}
      </div>
      <button className="auth-modal__submit" type="submit">Login</button>
    </form>
  )
}
