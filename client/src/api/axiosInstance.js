/**
 * Axios instance used by every API call in this app.
 *
 * Key behaviours:
 *  - Sends cookies on every request (withCredentials: true).
 *  - Echoes the readable CSRF cookie in the X-CSRF-Token header so the
 *    server can verify state-changing requests.
 *  - On a 401 response it attempts one silent token refresh via
 *    POST /auth/refresh (which only carries the refreshToken cookie).
 *  - If the refresh succeeds the original request is retried once.
 *  - If the refresh fails (expired / revoked session) the user is
 *    signed out and redirected to /login.
 *  - Concurrent requests that all 401 at the same time queue behind a
 *    single refresh call — they don't each fire their own refresh.
 *
 * Configuration is centralized in client/src/lib/apiConfig.js.
 */

import axios from "axios";
import { api, BASE_URL, getAxiosCsrfToken } from "../lib/apiConfig.js";

// ─────────────────────────────────────────────────────────────────────────────
// INSTANCE
// ─────────────────────────────────────────────────────────────────────────────
const apiInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Sync csrf token on every request
apiInstance.interceptors.request.use((config) => {
  const csrfToken = getAxiosCsrfToken();
  if (csrfToken) {
    config.headers["X-CSRF-Token"] = csrfToken;
  }
  return config;
});

// ─────────────────────────────────────────────────────────────────────────────
// CSRF HEADER — the CSRF token is not an auth token; it is a non-HttpOnly
// cookie issued by the backend specifically so JS can echo it back.
// ─────────────────────────────────────────────────────────────────────────────
// Incremented after every successful refresh. A request is stamped with the
// current epoch when sent; if it 401s after a newer token already exists, we
// simply retry it instead of triggering a second (unnecessary) refresh.
let tokenEpoch = 0;

api.interceptors.request.use((config) => {
  config._tokenEpoch = tokenEpoch;
  const csrfToken = getAxiosCsrfToken();
  if (csrfToken) {
    if (typeof config.headers?.set === "function") {
      config.headers.set("X-CSRF-Token", csrfToken);
    } else {
      config.headers["X-CSRF-Token"] = csrfToken;
    }
  }
  return config;
});

// ─────────────────────────────────────────────────────────────────────────────
// REFRESH STATE — shared across all in-flight requests
// ─────────────────────────────────────────────────────────────────────────────
let isRefreshing   = false;
let refreshQueue   = [];          // { resolve, reject }[]

function processQueue(error) {
  refreshQueue.forEach((p) =>
    error ? p.reject(error) : p.resolve()
  );
  refreshQueue = [];
}

// ─────────────────────────────────────────────────────────────────────────────
// RESPONSE INTERCEPTOR
// ─────────────────────────────────────────────────────────────────────────────
api.interceptors.response.use(
  // Pass successful responses straight through
  (response) => response,

  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) return Promise.reject(error);

    // Only intercept 401s; refresh calls themselves are never retried here
    // (prevents an infinite refresh loop).
    const is401            = error.response?.status === 401;
    const alreadyRetried   = originalRequest._retry === true;
    const isRefreshRequest = originalRequest.url?.includes("/auth/refresh");

    if (!is401 || isRefreshRequest) {
      return Promise.reject(error);
    }

    // Already retried once — never loop. This also covers a retry that 401s
    // because the session was revoked in the meantime.
    if (alreadyRetried) {
      _handleSessionExpired();
      return Promise.reject(error);
    }

    // This request was sent with an older token, but a refresh has since
    // succeeded. Retry it with the current cookies — no new refresh needed.
    // (Without this, 401s that arrive just after a refresh would each start
    // another rotation.)
    if (originalRequest._tokenEpoch < tokenEpoch) {
      originalRequest._retry = true;
      return api(originalRequest);
    }

    // ── Queue concurrent requests while a refresh is in-flight ───────────
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        refreshQueue.push({ resolve, reject });
      }).then(() => {
        // Mark as retried so a second 401 on the retry doesn't re-queue
        originalRequest._retry = true;
        return api(originalRequest);
      });
    }

    // ── This request triggers the refresh ────────────────────────────────
    isRefreshing = true;
    originalRequest._retry = true;

    try {
      // POST /auth/refresh via the shared instance so withCredentials and the
      // CSRF header are applied. The refreshToken cookie is sent because its
      // path (/api/v1/auth) matches this endpoint. The response interceptor
      // deliberately ignores /auth/refresh 401s, so this cannot loop.
      await api.post("/auth/refresh");

      // Refresh succeeded — backend set fresh accessToken + refreshToken cookies
      tokenEpoch += 1;
      processQueue(null);
      return api(originalRequest);         // retry the original request
    } catch (refreshError) {
      // Refresh failed — session is gone; sign the user out
      processQueue(refreshError);
      _handleSessionExpired();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// SESSION EXPIRY HANDLER
// Clears local auth state and sends the user to /login.
// We dispatch a custom DOM event so AuthContext can react without us
// importing it here (avoids a circular dependency).
// ─────────────────────────────────────────────────────────────────────────────
function _handleSessionExpired() {
  // Let AuthContext know it should clear the user state
  window.dispatchEvent(new CustomEvent("auth:session-expired"));

  // Only redirect if not already on the login page
  if (!window.location.pathname.startsWith("/login")) {
    window.location.href = "/login?reason=session-expired";
  }
}

export default apiInstance;
