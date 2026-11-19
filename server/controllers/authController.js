import User from "../models/userModel.js";
import RefreshSession from "../models/refreshSessionModel.js";
import HandleError from "../utils/handleError.js";
import handleAsyncError from "../middleware/handleAsyncError.js";
import {
  signAccessToken,
  generateRefreshToken,
  clearAuthCookies,
  accessCookieOptions,
  refreshCookieOptions,
  REFRESH_MS,
} from "../utils/jwtToken.js";

// ─────────────────────────────────────────────────────────────────────────────
// REFRESH TOKEN ROTATION
// POST /api/v1/auth/refresh
//
// Flow:
//  1. Read raw refresh token from the httpOnly cookie and hash it.
//  2. Atomically claim it: the rotation only applies if that hash is still
//     current, the session is active and it hasn't expired. This makes two
//     simultaneous refreshes with the same token safe — only one can win.
//  3. If the presented hash matches `previousTokenHash` instead, the token was
//     already rotated and is being replayed → revoke the whole session.
//  4. Issue a new access + refresh pair bound to the same session id.
// ─────────────────────────────────────────────────────────────────────────────
export const refreshTokens = handleAsyncError(async (req, res, next) => {
  const rawRefresh = req.cookies?.refreshToken;

  if (!rawRefresh) {
    return next(new HandleError("No refresh token provided", 401));
  }

  const hash = RefreshSession.hashToken(rawRefresh);
  const newRawRefresh = generateRefreshToken();
  const newHash = RefreshSession.hashToken(newRawRefresh);

  const userAgent = req.headers?.["user-agent"]?.slice(0, 300);
  const update = {
    $set: {
      previousTokenHash: hash, // single-use reuse-detection window
      tokenHash:         newHash,
      expiresAt:         new Date(Date.now() + REFRESH_MS),
      ...(userAgent ? { userAgent } : {}),
    },
  };

  // Atomic compare-and-set. A concurrent request with the same token will not
  // match `tokenHash` any more and therefore cannot rotate it a second time.
  const session = await RefreshSession.findOneAndUpdate(
    {
      tokenHash: hash,
      isRevoked: false,
      expiresAt: { $gt: new Date() },
    },
    update,
    { new: true, runValidators: true }
  );

  if (!session) {
    // Was this token just rotated (i.e. someone replayed the old one)?
    const staleSession = await RefreshSession.findOne({
      previousTokenHash: hash,
    });

    if (staleSession && !staleSession.isRevoked) {
      staleSession.isRevoked = true;
      await staleSession.save();
    }

    clearAuthCookies(res);
    return next(
      new HandleError(
        staleSession
          ? "Refresh token reuse detected. Session revoked for security. Please log in again."
          : "Invalid, expired, or revoked refresh token. Please log in again.",
        401
      )
    );
  }

  // ── Account status checks (reuse the same rules as login) ────────────────
  const user = await User.findById(session.user);

  if (!user || user.isDeleted || !user.isActive) {
    session.isRevoked = true;
    await session.save();
    clearAuthCookies(res);
    return next(
      new HandleError("User account is not available. Please log in again.", 401)
    );
  }

  const newAccessToken = signAccessToken(user, session._id);

  res
    .cookie("accessToken",  newAccessToken, accessCookieOptions())
    .cookie("refreshToken", newRawRefresh,  refreshCookieOptions());

  res.status(200).json({ success: true });
});

// ─────────────────────────────────────────────────────────────────────────────
// LOGOUT ALL SESSIONS
// POST /api/v1/auth/logout-all
// Revokes every active session for the current user (all devices).
// ─────────────────────────────────────────────────────────────────────────────
export const logoutAll = handleAsyncError(async (req, res) => {
  await RefreshSession.revokeAllForUser(req.user._id);
  clearAuthCookies(res);
  res.status(200).json({
    success: true,
    message: "Logged out from all devices successfully",
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET ACTIVE SESSIONS (optional — useful for a "devices" UI)
// GET /api/v1/auth/sessions
// ─────────────────────────────────────────────────────────────────────────────
export const getActiveSessions = handleAsyncError(async (req, res) => {
  const sessions = await RefreshSession.find({
    user:      req.user._id,
    isRevoked: false,
    expiresAt: { $gt: new Date() },
  })
    .select("userAgent ipAddress createdAt expiresAt")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, sessions });
});
