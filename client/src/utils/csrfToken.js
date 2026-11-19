/**
 * The CSRF token is deliberately NOT an authentication token: it is a
 * non-HttpOnly cookie issued by the backend so JavaScript can echo it back in
 * the X-CSRF-Token header on state-changing requests.
 */
export function getCsrfToken() {
  const entry = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("csrfToken="));
  return entry ? decodeURIComponent(entry.split("=")[1]) : null;
}

/** Headers object for raw fetch() calls that carry auth cookies. */
export function csrfHeaders(extra = {}) {
  const token = getCsrfToken();
  return token ? { ...extra, "X-CSRF-Token": token } : extra;
}
