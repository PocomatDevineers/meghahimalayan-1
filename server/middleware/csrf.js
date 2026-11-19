import crypto from "crypto";
import HandleError from "../utils/handleError.js";
import { ensureCsrfCookie } from "../utils/jwtToken.js";

// ─────────────────────────────────────────────────────────────────────────────
// CSRF PROTECTION (double-submit cookie)
//
// A readable `csrfToken` cookie is issued to every browser. Every unsafe
// request (POST/PUT/PATCH/DELETE) that carries an auth cookie must echo that
// value in the `X-CSRF-Token` header. A cross-site attacker can neither read
// the cookie nor set a custom header without passing our CORS allowlist.
// ─────────────────────────────────────────────────────────────────────────────

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Issue the CSRF cookie when a browser first contacts the API. */
export function ensureCsrfCookieMiddleware(req, res, next) {
  ensureCsrfCookie(req, res);
  next();
}

export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  // Unauthenticated endpoints (login/register/forgot-password) have no auth
  // cookies to protect yet, so there is no session for an attacker to ride.
  const hasAuthCookie = Boolean(
    req.cookies?.accessToken || req.cookies?.refreshToken
  );
  if (!hasAuthCookie) return next();

  const cookieToken = req.cookies?.csrfToken;
  const headerToken = req.headers?.["x-csrf-token"];

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    cookieToken.length === 0 ||
    cookieToken !== headerToken
  ) {
    return next(new HandleError("CSRF token missing or invalid", 403));
  }

  // Constant-time comparison to avoid leaking the token via timing.
  const a = Buffer.from(cookieToken);
  const b = Buffer.from(headerToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(new HandleError("CSRF token missing or invalid", 403));
  }

  next();
}
