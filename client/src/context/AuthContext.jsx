import { createContext, useContext, useState, useEffect } from "react";
import { clearUserCache } from "../api/cachedClient";

import {
  fetchCurrentUser,
  loginUser,
  registerUser,
  logoutUser,
  googleLoginUser,
  updateProfile as updateProfileApi,
} from "../api/authClient";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Bootstrap: load the current user on mount ─────────────────────────────
  useEffect(() => {
    fetchCurrentUser()
      .then((data) => setUser(data?.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // ── Listen for session-expired events fired by the axios interceptor ──────
  // When the refresh token is gone / revoked the interceptor dispatches this
  // event rather than importing AuthContext directly (avoids circular dep).
  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
      clearUserCache();
    };
    window.addEventListener("auth:session-expired", handleExpired);
    return () => window.removeEventListener("auth:session-expired", handleExpired);
  }, []);

  // ── Actions ───────────────────────────────────────────────────────────────

  const login = async ({ email, password }) => {
    const data = await loginUser({ email, password });
    setUser(data.user);
    clearUserCache();
    return data;
  };

  const signup = async ({ name, email, password, phone, marketingOptIn }) => {
    const data = await registerUser({ name, email, password, phone, marketingOptIn });
    setUser(data.user);
    clearUserCache();
    return data;
  };

  const updateProfile = async (fields) => {
    const data = await updateProfileApi(fields);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
    clearUserCache();
  };

  const loginWithGoogle = async ({ idToken, accessToken }) => {
    const data = await googleLoginUser({ idToken, accessToken });
    setUser(data.user);
    clearUserCache();
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        signup,
        logout,
        loginWithGoogle,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
