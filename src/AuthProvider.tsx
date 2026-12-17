import { useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "./AuthContext";
import { getSession } from "./api/authClient";

// US-03: on every page load, ask the server whether the session cookie is still valid.
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const checkSession = async () => {
      try {
        const session = await getSession(controller.signal);
        if (!controller.signal.aborted) {
          setIsLoggedIn(session !== null);
        }
      } catch {
        if (!controller.signal.aborted) {
          setIsLoggedIn(false);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    checkSession();

    return () => controller.abort();
  }, []);

  return (
    <AuthContext.Provider value={{ isLoggedIn, setIsLoggedIn, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}
