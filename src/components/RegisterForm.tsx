import { useState } from "react";
import type { SubmitEvent } from "react";
import { getPasswordError } from "./passwordValidation";

import CircularProgress from "@mui/material/CircularProgress";
import TextField from "@mui/material/TextField";
import Stack from "@mui/material/Stack";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

type RegisterProps = {
  onSuccess: () => void;
};

export default function RegisterForm({ onSuccess }: RegisterProps) {
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordTyped, setPasswordTyped] = useState(false);
  const passwordError = passwordTyped ? getPasswordError(password, confirmPassword) : "";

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
          autoComplete="new-password"
          value={password}
          type="password"
          onChange={(event) => {
            setPassword(event.target.value);
            setPasswordTyped(true);
          }}
          error={
            Boolean(passwordError)
            && passwordError !== "Passwords do not match."
          }
          helperText={
            passwordError !== "Passwords do not match."
            ? passwordError
            : ""
          }
        />
        <TextField
          required
          label="Confirm Password"
          name="confirmPassword"
          autoComplete="new-password"
          value={confirmPassword}
          type="password"
          onChange={(event) => setConfirmPassword(event.target.value)}
          error={passwordError === "Passwords do not match."}
          helperText={
            passwordError === "Passwords do not match."
            ? passwordError
            : ""
          }
        />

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
            aria-label={isLoading ? "Registering" : "Register"}
          >
            {isLoading ? (
              <CircularProgress size={18} thickness={4} color="inherit" />
            ) : (
              "Register"
            )}
          </Button>
        </Box>
      </Stack>
    </form>
  );
}