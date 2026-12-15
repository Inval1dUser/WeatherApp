import { useState } from "react";
import type { SubmitEvent } from "react";
import { getPasswordError } from "../logic/passwordValidation";

//material UI
import FormGroup from "@mui/material/FormGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import FormHelperText from "@mui/material/FormHelperText";
import CircularProgress from "@mui/material/CircularProgress";

type LoginProps = {
  onSuccess: () => void;
};

export default function Login({ onSuccess }: LoginProps) {
  const [message, setMessage] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const passwordError = getPasswordError(password);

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
      const res = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password, rememberMe }),
      });
      if (!res.ok) {
        const data = await res.json();
        setMessage(data.error ?? "Login failed");
        return;
      }
    } catch {
      setMessage("Unable to connect to the server. Please try again.");
      return;
    } finally {
      setIsLoading(false);
    }
    onSuccess();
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
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {!message && password && passwordError && (
            <FormHelperText error role="status">
              {passwordError}
            </FormHelperText>
          )}
        </label>
        <FormGroup>
          <FormControlLabel
            control={
              <Checkbox
                name="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
            }
            label="Remember me"
            sx={{
              "&&": {
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                whiteSpace: "nowrap",
              },
              "& .MuiFormControlLabel-label": {
                fontSize: "0.75rem",
              },
            }}
          />
        </FormGroup>

        {message && <p role="status">{message}</p>}
      </div>
      <button
        className="auth-modal__submit"
        type="submit"
        disabled={isLoading}
        aria-busy={isLoading}
        aria-label={isLoading ? "Logging in" : "Login"}
      >
        {isLoading ? (
          <CircularProgress size={18} thickness={4} color="inherit" />
        ) : (
          "Login"
        )}
      </button>
    </form>
  );
}
