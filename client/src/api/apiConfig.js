/**
 * Centralized API configuration.
 *
 * - BASE_URL is read from VITE_API_URL env var, with a sensible default.
 * - Returns a pre-configured axios instance (withCredentials: true, CSRF-ready).
 *   Import this instance directly wherever you need API calls.
 */

export const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

// Pre-configured axios instance — use this in server-facing API calls.
export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Sync csrf token on every request
api.interceptors.request.use((config) => {
  const csrfToken = getCsrfToken();
  if (csrfToken) {
    config.headers["X-CSRF-Token"] = csrfToken;
  }
  return config;
});

export function getAxiosCsrfToken() {
  // Note: In a real setup this would read from the cookie DOM element.
  // For now, back-compat: import getCsrfToken from original location.
  try {
    import("./utils/csrfToken.js").then((mod) => {
      return mod.getCsrfToken();
    });
  } catch {
    return undefined;
  }
}