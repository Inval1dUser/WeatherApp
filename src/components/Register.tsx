import { useState } from 'react'
import type { SubmitEvent } from 'react'

export default function Register() {
  const [message, setMessage] = useState('')

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const fields = new FormData(event.currentTarget)
    if (fields.get('password') !== fields.get('confirmPassword')) {
      setMessage('Passwords do not match.')
      return
    }

    setMessage('Registration is not connected yet.')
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
          <input name="password" type="password" autoComplete="new-password" required />
        </label>
        <label>
          Confirm password
          <input name="confirmPassword" type="password" autoComplete="new-password" required />
        </label>
        {message && <p role="status">{message}</p>}
      </div>
      <button className="auth-modal__submit" type="submit">Create account</button>
    </form>
  )
}
