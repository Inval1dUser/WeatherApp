import { useState } from "react";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import CloseIcon from '@mui/icons-material/Close';
import IconButton from "@mui/material/IconButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import ToggleButton from "@mui/material/ToggleButton";

type AuthMode = "login" | "register";

type AuthModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
};

export default function AuthModal({ isOpen, onClose, onLoginSuccess }: AuthModalProps) {
  const [authMode, setAuthMode] = useState<AuthMode>("login");

  const handleClose = () => {
    // Reopen in login mode even if the dialog was closed from registration.
    setAuthMode("login");
    onClose();
  };

  const handleSuccess = () => {
    onLoginSuccess();
    onClose();
  };

  const handleModeChange = (
    _event: React.MouseEvent<HTMLElement>,
    nextMode: AuthMode | null
  ) => {
    // Prevent deselecting the active mode when clicking it again.
    if (nextMode !== null) {
      setAuthMode(nextMode);
    }
  };

  return (
    <Dialog fullWidth open={isOpen} onClose={handleClose}>
      <DialogTitle>
        {authMode === "login" ? "Login" : "Register"}
        <IconButton
          aria-label="close"
          onClick={handleClose}
          sx={{
            position: 'absolute',
            right: 8,
            top: 8
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <ToggleButtonGroup
          value={authMode}
          exclusive
          fullWidth
          size="small"
          color="primary"
          aria-label="Account options"
          onChange={handleModeChange}
          sx={{
            mb: 2.5,
            "& .MuiToggleButton-root": {
              textTransform: "none",
              fontWeight: 500,
              "&.Mui-selected": {
                fontWeight: 600,
              },
            },
          }}
        >
          <ToggleButton value="login">Login</ToggleButton>
          <ToggleButton value="register">Register</ToggleButton>
        </ToggleButtonGroup>
        {
          authMode === "login"
          ? <LoginForm onSuccess={handleSuccess} />
          : <RegisterForm onSuccess={handleSuccess} />
        }
      </DialogContent>
    </Dialog>
  );
}