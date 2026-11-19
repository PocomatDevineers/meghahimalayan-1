/**
 * Authentication API client.
 *
 * All calls go through the shared axios instance which:
 *  - attaches cookies automatically (withCredentials: true)
 *  - silently refreshes the access token on 401 and retries once
 *  - redirects to /login if the session is fully expired
 */
import api from "./axiosInstance.js";

// ─── Register ────────────────────────────────────────────────────────────────
export async function registerUser({ name, email, password, phone, marketingOptIn }) {
  const { data } = await api.post("/register", {
    name,
    email,
    password,
    phone,
    marketingOptIn,
  });
  return data;
}

// ─── Login ───────────────────────────────────────────────────────────────────
export async function loginUser({ email, password }) {
  const { data } = await api.post("/login", { email, password });
  return data;
}

// ─── Logout ──────────────────────────────────────────────────────────────────
export async function logoutUser() {
  const { data } = await api.post("/logout");
  return data;
}

// ─── Logout all devices ──────────────────────────────────────────────────────
export async function logoutAllDevices() {
  const { data } = await api.post("/auth/logout-all");
  return data;
}

// ─── Current user ────────────────────────────────────────────────────────────
export async function fetchCurrentUser() {
  try {
    const { data } = await api.get("/me");
    return data;
  } catch (err) {
    // 401 after a failed refresh means no active session — return null
    if (err.response?.status === 401) return null;
    throw err;
  }
}

// ─── Update profile ──────────────────────────────────────────────────────────
export async function updateProfile({ name, email, phone, marketingOptIn }) {
  const { data } = await api.put("/me/update", {
    name,
    email,
    phone,
    marketingOptIn,
  });
  return data;
}

// ─── Forgot password ─────────────────────────────────────────────────────────
export async function forgotPassword({ email }) {
  const { data } = await api.post("/password/forgot", { email });
  return data;
}

// ─── Reset password ──────────────────────────────────────────────────────────
export async function resetPassword({ token, password, confirmPassword }) {
  const { data } = await api.put(`/password/reset/${token}`, {
    password,
    confirmPassword,
  });
  return data;
}

// ─── Google login ────────────────────────────────────────────────────────────
export async function googleLoginUser({ idToken, accessToken }) {
  if (!idToken && !accessToken) {
    throw new Error("Google token was not received");
  }
  const { data } = await api.post("/auth/google", { idToken, accessToken });
  return data;
}
