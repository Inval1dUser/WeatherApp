import { useState } from "react";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import CloseIcon from '@mui/icons-material/Close';
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";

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

  return (
    <Dialog open={isOpen} onClose={handleClose}>
      <DialogTitle>
        <Stack
          direction="row"
          divider={<Divider orientation="vertical" flexItem />}
          spacing={3}
          sx={{ display: "flex", justifyContent: "center" }}
        >
          <Button
            onClick={() => setAuthMode("login")}
          >
            Login
          </Button>
          <Button
            onClick={() => setAuthMode("register")}
          >
            Register
          </Button>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <IconButton
          aria-label="close"
          onClick={handleClose}
          sx={(theme) => ({
            position: 'absolute',
            right: 8,
            top: 8,
            color: theme.palette.grey[500],
          })}
        >
          <CloseIcon />
        </IconButton>
        {
          authMode === "login"
          ? <LoginForm onSuccess={handleSuccess} />
          : <RegisterForm onSuccess={handleSuccess} />
        }
      </DialogContent>
    </Dialog>
  );
}

//   return (
//     <dialog
//       className="auth-modal"
//       ref={dialogRef}
//       aria-labelledby="auth-modal-title"
//       onClose={handleClose}
//     >
//       <div className="auth-modal__header">
//         <h2 id="auth-modal-title">
//           {authMode === "login" ? "Login" : "Register"}
//         </h2>
//         <button
//           className="auth-modal__close"
//           type="button"
//           aria-label="Close"
//           onClick={() => dialogRef.current?.close()}
//         >
//           &times;
//         </button>
//       </div>

//       <div className="auth-modal__tabs" aria-label="Account options">
//         <button
//           className={authMode === "login" ? "is-selected" : ""}
//           type="button"
//           aria-pressed={authMode === "login"}
//           onClick={() => setAuthMode("login")}
//         >
//           Login
//         </button>
//         <button
//           className={authMode === "register" ? "is-selected" : ""}
//           type="button"
//           aria-pressed={authMode === "register"}
//           onClick={() => setAuthMode("register")}
//         >
//           Register
//         </button>
//       </div>

//       {isOpen &&
//         (authMode === "login" ? (
//           <LoginForm onSuccess={handleSuccess} />
//         ) : (
//           <RegisterForm onSuccess={handleSuccess} />
//         ))}
//     </dialog>
//   );
// };
