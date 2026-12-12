import { useState } from 'react'
import type { SubmitEvent } from 'react'

type RegisterProps = {
  onSuccess: () => void
}

export default function Register({ onSuccess }: RegisterProps) {
  const [message, setMessage] = useState('')

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const fields = new FormData(event.currentTarget)
    if (fields.get('password') !== fields.get('confirmPassword')) {
      setMessage('Passwords do not match.')
      return
    }

    const formData = {
      username: fields.get('username') as string,
      password: fields.get('password') as string,
    }

    fetch('/api/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData),
      }).then(async (res) => {
        if (!res.ok) {
          const data = await res.json()
          setMessage(data.error ?? 'Registration failed')
          return
        }
        onSuccess()
      })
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
