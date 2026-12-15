import { useState } from "react";
import type { SubmitEvent } from "react";
import { getPasswordError } from "../logic/passwordValidation";
import FormHelperText from "@mui/material/FormHelperText";
import CircularProgress from "@mui/material/CircularProgress";

type RegisterProps = {
  onSuccess: () => void;
};

export default function Register({ onSuccess }: RegisterProps) {
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const passwordError = getPasswordError(password, confirmPassword);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;

    if (!username.trim()) {
      setMessage("Enter a username.");
      return;
    }

    if (passwordError) return;

    setIsLoading(true);
    setMessage("");
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = await res.json();
        setMessage(data.error ?? "Registration failed");
        return;
      }
      onSuccess();
    } catch {
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} onChange={() => setMessage("")}>
      <div className="auth-modal__fields">
        <label>
          Username
          <input
            name="username"
            type="text"
            autoComplete="username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label>
          Confirm password
          <input
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </label>

        {!message && password && passwordError && (
          <FormHelperText error role="status">
            {passwordError}
          </FormHelperText>
        )}

        {message && <p role="status">{message}</p>}
      </div>
      <button
        className="auth-modal__submit"
        type="submit"
        disabled={isLoading}
        aria-busy={isLoading}
        aria-label={isLoading ? "Creating account" : "Create account"}
      >
        {isLoading ? (
          <CircularProgress size={18} thickness={4} color="inherit" />
        ) : (
          "Create account"
        )}
      </button>
    </form>
  );
}
