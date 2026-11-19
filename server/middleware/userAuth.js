import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import HandleError from "../utils/handleError.js";
import handleAsyncError from "./handleAsyncError.js";
import User from "../models/userModel.js";
import RefreshSession from "../models/refreshSessionModel.js";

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
          `Role '${req.user.role}' is not permitted to access this resource.`,
          403
        )
      );
    }

    next();
  };
};
