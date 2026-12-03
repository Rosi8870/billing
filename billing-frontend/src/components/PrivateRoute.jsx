import { useContext } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { AuthContext } from "../context/authContextObject";

export default function PrivateRoute() {
  const { auth } = useContext(AuthContext);

  if (!auth) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
