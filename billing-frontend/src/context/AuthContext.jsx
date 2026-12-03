import { useEffect, useState } from "react";
import { AuthContext } from "./authContextObject";
import api from "../api/axios";

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!auth || user) return;
    let cancelled = false;
    api
      .get("/auth/me")
      .then((res) => {
        if (!cancelled && res.data) {
          localStorage.setItem("user", JSON.stringify(res.data));
          setUser(res.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [auth, user]);

  const login = (token, userData = null) => {
    localStorage.setItem("token", token);
    setAuth(token);
    if (userData) {
      localStorage.setItem("user", JSON.stringify(userData));
      setUser(userData);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setAuth(null);
    setUser(null);
    window.location.href = "/";
  };

  return (
    <AuthContext.Provider value={{ auth, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
