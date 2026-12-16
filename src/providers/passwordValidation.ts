export function getPasswordError(password: string, confirmPassword?: string) {
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }
  if (/\s/.test(password)) {
    return "Password must not contain spaces.";
  }
  if (!/[!@#$%^&*]/.test(password)) {
    return "Password must contain at least one special character (!@#$%^&*).";
  }
  if (confirmPassword && password !== confirmPassword) {
    return "Passwords do not match.";
  }
  return "";
}
