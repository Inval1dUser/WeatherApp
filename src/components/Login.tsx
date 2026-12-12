import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { set } from 'zod'

type LoginProps = {
  onSuccess: () => void
}

export default function Login({ onSuccess }: LoginProps) {
  const [message, setMessage] = useState('')

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    
    event.preventDefault()
    const { username, password } = event.currentTarget.elements as typeof event.currentTarget.elements & {
      username: HTMLInputElement
      password: HTMLInputElement
    } 

    const formData = {
      username: username.value,
      password: password.value,
    }

    fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: formData.username,
        password: formData.password
      }),
    }).then(async (res) => {
      if (!res.ok) {
        const data = await res.json()
        setMessage(data.error ?? 'Login failed')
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
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {message && <p role="status">{message}</p>}
      </div>
      <button className="auth-modal__submit" type="submit">Login</button>
    </form>
  )
}
