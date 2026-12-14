import { useState } from "react";
import type { SubmitEvent } from "react";
import { set } from "zod";

//material UI
import FormGroup from "@mui/material/FormGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Checkbox from "@mui/material/Checkbox";

type LoginProps = {
  onSuccess: () => void;
};

export default function Login({ onSuccess }: LoginProps) {
  const [message, setMessage] = useState("");

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { username, password, rememberMe } = event.currentTarget
      .elements as typeof event.currentTarget.elements & {
      username: HTMLInputElement;
      password: HTMLInputElement;
      rememberMe: HTMLInputElement;
    };

    const formData = {
      username: username.value,
      password: password.value,
      rememberMe: rememberMe.checked,
    };

    fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(formData),
    }).then(async (res) => {
      if (!res.ok) {
        const data = await res.json();
        setMessage(data.error ?? "Login failed");
        return;
      }
      onSuccess();
    });
  };

  return (
    <form onSubmit={handleSubmit} onChange={() => setMessage("")}>
      <div className="auth-modal__fields">
        <label>
          Username
          <input name="username" type="text" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>

        <FormGroup>
          <FormControlLabel
            control={<Checkbox name="rememberMe" />}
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
      <button className="auth-modal__submit" type="submit">
        Login
      </button>
    </form>
  );
}
