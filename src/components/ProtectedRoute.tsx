import { Navigate, Outlet } from "react-router";
import { useAuth } from "../AuthContext";

export default function ProtectedRoute() {
  const { isLoggedIn, isLoading } = useAuth();

  if (isLoading) {
    return <p>Loading...</p>;
  }

  if (!isLoggedIn) {
    return <Navigate to="/aboutUs" replace state={{ openLogin: true }} />;
  }

  return <Outlet />;
}
