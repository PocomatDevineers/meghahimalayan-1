import jwt from "jsonwebtoken";
import crypto from "crypto";
import RefreshSession from "../models/refreshSessionModel.js";

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const ACCESS_TOKEN_EXPIRE  = process.env.ACCESS_TOKEN_EXPIRE  || "15m";
const REFRESH_TOKEN_EXPIRE = process.env.REFRESH_TOKEN_EXPIRE || "7d";

// Convert "7d" → milliseconds for cookie maxAge
function parseDurationMs(str) {
  const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  const match = String(str).match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 86_400_000; // fallback 7 days
  return parseInt(match[1], 10) * units[match[2]];
}

export const ACCESS_MS  = parseDurationMs(ACCESS_TOKEN_EXPIRE);
export const REFRESH_MS = parseDurationMs(REFRESH_TOKEN_EXPIRE);

const isProduction = process.env.NODE_ENV === "production";

// Cross-origin cookie auth (trusted CORS origins + credentials) needs
// SameSite=None; Secure in production. Override with COOKIE_SAME_SITE if the
// frontend and API are on the same site and strict/lax is preferred.
const COOKIE_SAME_SITE = process.env.COOKIE_SAME_SITE || (isProduction ? "none" : "lax");
const COOKIE_SECURE    = isProduction || COOKIE_SAME_SITE === "none";

// ─────────────────────────────────────────────────────────────────────────────
// TOKEN GENERATION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sign a short-lived access token (15 min by default).
 * `sid` binds the token to the RefreshSession created at login/refresh so the
 * middleware can reject access tokens belonging to a revoked session.
 */
export function signAccessToken(user, sessionId) {
  return jwt.sign(
    {
      id:   String(user._id),
      role: user.role,
      // Unique id so every issued token is distinct even within the same
      // second (otherwise JWTs with identical claims + iat are identical).
      jti:  crypto.randomBytes(16).toString("hex"),
      ...(sessionId ? { sid: String(sessionId) } : {}),
    },
    process.env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: ACCESS_TOKEN_EXPIRE,
      algorithm: "HS256",
      issuer:    "megahimalayan",
      audience:  "megahimalayan-client",
    }
  );
}

/**
 * Extract the session id from an access token for logout. Signature, issuer
 * and audience are still verified; expiry is ignored so a user can log out
 * even after the short-lived access token has expired. The access cookie is
 * sent to /logout, while the refresh cookie is scoped to /api/v1/auth, so
 * this is the reliable way to revoke the current session on logout.
 */
export function getSessionIdFromAccessToken(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, {
      algorithms: ["HS256"],
      issuer: "megahimalayan",
      audience: "megahimalayan-client",
      ignoreExpiration: true,
    });
    return typeof payload?.sid === "string" ? payload.sid : null;
  } catch {
    return null;
  }
}

/**
 * Generate a cryptographically random refresh token (opaque string).
 * Only its HMAC (keyed with REFRESH_TOKEN_SECRET) is persisted — never the raw
 * token. See RefreshSession.hashToken.
 */
export function generateRefreshToken() {
  return crypto.randomBytes(64).toString("hex");
}

// ─────────────────────────────────────────────────────────────────────────────
// COOKIE HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export function accessCookieOptions() {
  return {
    httpOnly: true,
    secure:   COOKIE_SECURE,
    sameSite: COOKIE_SAME_SITE,
    maxAge:   ACCESS_MS,
    path:     "/",
  };
}

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure:   COOKIE_SECURE,
    sameSite: COOKIE_SAME_SITE,
    maxAge:   REFRESH_MS,
    // Scoped to the refresh endpoint; never sent to unrelated APIs.
    path:     "/api/v1/auth",
  };
}

export function csrfCookieOptions() {
  return {
    // Deliberately readable by our frontend JS so it can echo it in a header.
    httpOnly: false,
    secure:   COOKIE_SECURE,
    sameSite: COOKIE_SAME_SITE,
    maxAge:   REFRESH_MS,
    path:     "/",
  };
}

function clearCookieOptions(path = "/") {
  return {
    httpOnly: true,
    secure:   COOKIE_SECURE,
    sameSite: COOKIE_SAME_SITE,
    path,
  };
}

/** Set the double-submit CSRF cookie if the browser doesn't have one yet. */
export function ensureCsrfCookie(req, res) {
  if (req?.cookies?.csrfToken) return;
  const csrfToken = crypto.randomBytes(32).toString("hex");
  res.cookie("csrfToken", csrfToken, csrfCookieOptions());
}

// ─────────────────────────────────────────────────────────────────────────────
// CLEAR BOTH COOKIES (logout / revocation)
// ─────────────────────────────────────────────────────────────────────────────

export function clearAuthCookies(res) {
  res.clearCookie("accessToken",  clearCookieOptions("/"));
  res.clearCookie("refreshToken", clearCookieOptions("/api/v1/auth"));
}

// ─────────────────────────────────────────────────────────────────────────────
// SEND TOKENS — called after every successful login / register / Google login
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Creates a new RefreshSession, sets both HttpOnly cookies + CSRF cookie, and
 * sends a JSON body containing only public user data (never tokens).
 *
 * @param {object} user        - Mongoose User document
 * @param {number} statusCode  - HTTP status to send
 * @param {object} res         - Express response
 * @param {object} [req]       - Express request (user-agent / IP / CSRF cookie)
 */
export async function sendTokens(user, statusCode, res, req = null) {
  // 1. Create the session first — its id is embedded in the access token.
  const rawRefresh = generateRefreshToken();
  const session = await RefreshSession.create({
    user:      user._id,
    tokenHash: RefreshSession.hashToken(rawRefresh),
    expiresAt: new Date(Date.now() + REFRESH_MS),
    userAgent: req?.headers?.["user-agent"]?.slice(0, 300) || "",
    ipAddress: (req?.ip || req?.connection?.remoteAddress || "").slice(0, 60),
  });

  // 2. Sign the access token bound to this session.
  const accessToken = signAccessToken(user, session._id);

  // 3. Set cookies — tokens never appear in the JSON body.
  // The CSRF cookie is issued by the global middleware in index.js.
  res
    .cookie("accessToken",  accessToken,  accessCookieOptions())
    .cookie("refreshToken", rawRefresh,   refreshCookieOptions());

  // 4. JSON response — only public user data.
  const { password: _pw, googleId: _gid, ...safeUser } = user.toObject
    ? user.toObject()
    : user;

  res.status(statusCode).json({ success: true, user: safeUser });
}
