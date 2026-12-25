import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import HandleError from "../utils/handleError.js";
import handleAsyncError from "./handleAsyncError.js";
import User from "../models/userModel.js";
import RefreshSession from "../models/refreshSessionModel.js";

// ─────────────────────────────────────────────────────────────────────────────
// PER-IDENTIFIER AUTH ATTEMPT TRACKER (email/phone) with exponential backoff
//
// IP-only rate limiting (authLimiter in server/index.js) can be bypassed by
// rotating IPs. This in-process tracker keys on the login/forgot identifier
// (email or phone) and locks out after N failures with escalating backoff, so
// an attacker cannot distinguish valid accounts by timing/lockout either — a
// failed attempt is recorded even when the account does not exist.
//
// NOTE: in-memory only; resets on process restart. For multi-node deployments
// back this with Redis keyed on the same identifier.
// ─────────────────────────────────────────────────────────────────────────────

const AUTH_MAX_ATTEMPTS = 5;
const AUTH_LOCKOUT_BASE_MS = 15 * 60 * 1000; // 15 min
const AUTH_LOCKOUT_CAP_MS = 24 * 60 * 60 * 1000; // 24 h max

const authAttempts = new Map(); // identifier => { count, lockoutUntil }

export function recordAuthFailure(identifier) {
  const now = Date.now();
  let entry = authAttempts.get(identifier);
  if (!entry || now > entry.lockoutUntil) {
    entry = { count: 0, lockoutUntil: 0 };
  }
  entry.count += 1;
  if (entry.count >= AUTH_MAX_ATTEMPTS) {
    const backoff = Math.pow(2, entry.count - AUTH_MAX_ATTEMPTS) * AUTH_LOCKOUT_BASE_MS;
    entry.lockoutUntil = now + Math.min(backoff, AUTH_LOCKOUT_CAP_MS);
  }
  authAttempts.set(identifier, entry);
  return entry;
}

export function clearAuthAttempts(identifier) {
  authAttempts.delete(identifier);
}

export function getAuthLockout(identifier) {
  const entry = authAttempts.get(identifier);
  if (!entry || Date.now() > entry.lockoutUntil) return { locked: false, retryAfter: 0 };
  return { locked: true, retryAfter: Math.ceil((entry.lockoutUntil - Date.now()) / 1000) };
}

// Middleware: reject state-changing auth attempts when the identifier is locked out.
export const perIdentifierAuthLimiter = (req, res, next) => {
  const identifier = String(req.body?.email || req.body?.phone || "")
    .trim()
    .toLowerCase();
  if (!identifier) return next();

  const { locked, retryAfter } = getAuthLockout(identifier);
  if (locked) {
    return next(
      new HandleError(
        `Too many attempts. Please try again in ${retryAfter} seconds.`,
        429
      )
    );
  }
  next();
};

// ─────────────────────────────────────────────────────────────────────────────
// VERIFY USER AUTHENTICATION
//
// Reads the ACCESS TOKEN from the httpOnly "accessToken" cookie.
// Validates: signature, expiry, algorithm (HS256), issuer, audience.
// Checks: session active, user exists, account not deleted/inactive,
// password not changed. Attaches req.user for downstream handlers.
//
// The refresh token is intentionally NOT read here — it is only ever
// consumed by POST /api/v1/auth/refresh.
// ─────────────────────────────────────────────────────────────────────────────

export const verifyUserAuth = handleAsyncError(async (req, res, next) => {
  // ── 1. Extract access token from cookie ───────────────────────────────────
  const token = req.cookies?.accessToken;

  if (!token) {
    return next(
      new HandleError(
        "Authentication required. Please log in to access this resource.",
        401
      )
    );
  }

  // ── 2. Verify JWT (signature, expiry, algorithm, issuer, audience) ────────
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, {
      algorithms: ["HS256"],
      issuer:     "megahimalayan",
      audience:   "megahimalayan-client",
    });
  } catch (err) {
    // Surface a clean 401 — the interceptor on the frontend will trigger
    // a silent refresh when it receives this status.
    if (err.name === "TokenExpiredError") {
      return next(new HandleError("Access token expired.", 401));
    }
    if (err.name === "JsonWebTokenError") {
      return next(new HandleError("Invalid access token.", 401));
    }
    // Any other JWT error (NotBeforeError, etc.)
    return next(new HandleError("Token verification failed.", 401));
  }

  // ── 3. Verify the associated session is still active ─────────────────────
  // The access token carries the id of the RefreshSession it was issued with.
  // Logging out, logging out everywhere, or changing a password revokes those
  // sessions, so their access tokens must stop working immediately.
  if (!decoded.sid || !mongoose.isValidObjectId(decoded.sid)) {
    return next(
      new HandleError("Session is no longer valid. Please log in again.", 401)
    );
  }

  const session = await RefreshSession.findOne({
    _id:       decoded.sid,
    user:      decoded.id,
    isRevoked: false,
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!session) {
    return next(
      new HandleError("Session has expired or been revoked. Please log in again.", 401)
    );
  }

  // ── 4. Load user ──────────────────────────────────────────────────────────
  const user = await User.findById(decoded.id);

  if (!user) {
    return next(
      new HandleError("The account belonging to this token no longer exists.", 401)
    );
  }

  // ── 5. Account status checks ──────────────────────────────────────────────
  if (user.isDeleted) {
    return next(new HandleError("This account has been deleted.", 401));
  }

  if (!user.isActive) {
    return next(new HandleError("This account has been deactivated. Please contact support.", 403));
  }

  // ── 6. Password-change invalidation ──────────────────────────────────────
  // If the user changed their password after this token was issued, reject it.
  // Google/OAuth users have passwordChangedAt = null so this check is skipped.
  if (user.isPasswordChangedAfter(decoded.iat)) {
    return next(
      new HandleError("Password was recently changed. Please log in again.", 401)
    );
  }

  // ── 7. Attach user and continue ───────────────────────────────────────────
  req.user = user;
  next();
});

// ─────────────────────────────────────────────────────────────────────────────
// ROLE-BASED ACCESS CONTROL
// ─────────────────────────────────────────────────────────────────────────────
export const roleBasedAccess = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new HandleError("Authentication is required.", 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new HandleError(
          "Access denied.",
          403
        )
      );
    }

    next();
  };
};
