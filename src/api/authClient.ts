import { ApiError, apiRequest } from "./apiClient";

export interface AuthUser {
  username: string;
}

export function register(
  username: string,
  password: string,
): Promise<AuthUser> {
  return apiRequest<AuthUser>("/register", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
}

export function login(
  username: string,
  password: string,
  rememberMe: boolean,
): Promise<AuthUser> {
  return apiRequest<AuthUser>("/login", {
    method: "POST",
    body: JSON.stringify({ username, password, rememberMe }),
  });
}

export function logout(): Promise<void> {
  return apiRequest<void>("/logout", { method: "POST" });
}

export async function getSession(signal?: AbortSignal): Promise<AuthUser | null> {
  try {
    return await apiRequest<AuthUser>("/me", { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
