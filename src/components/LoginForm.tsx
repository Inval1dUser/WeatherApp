import { useState } from "react";
import type { SubmitEvent } from "react";
import { getPasswordError } from "../providers/passwordValidation";

import FormGroup from "@mui/material/FormGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";
import CircularProgress from "@mui/material/CircularProgress";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

type LoginProps = {
  onSuccess: () => void;
};

export default function LoginForm({ onSuccess }: LoginProps) {
  const [message, setMessage] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordTyped, setPasswordTyped] = useState(false);
  const passwordError = passwordTyped ? getPasswordError(password) : "";
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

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
      <Stack spacing={1}>
        <TextField
          required
          label="Username"
          name="username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <TextField
          required
          label="Password"
          name="password"
          autoComplete="current-password"
          value={password}
          type="password"
          onChange={(event) => {
            setPassword(event.target.value);
            setPasswordTyped(true);
          }}
          error={Boolean(passwordError)}
          helperText={passwordError}
        />
        <FormGroup>
          <FormControlLabel
            control={
              <Checkbox
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
            }
            label="Remember me"
          />
        </FormGroup>

        <Snackbar
          open={Boolean(message)}
          autoHideDuration={4000}
          onClose={() => setMessage("")}
        >
          <Alert severity="error" onClose={() => setMessage("")}>
            {message}
          </Alert>
        </Snackbar>

        <Box sx={{ display: "flex", justifyContent: "center" }}>
          <Button
            variant="contained"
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
          </Button>
        </Box>
      </Stack>
    </form>
  );
}
