import mongoose from "mongoose";
import crypto from "crypto";

// ─────────────────────────────────────────────────────────────────────────────
// REFRESH SESSION
//
// One document = one active login session.
// We NEVER store the raw refresh token — only a SHA-256 hash of it.
// This means a stolen DB dump cannot be used to forge refresh tokens.
//
// Rotation: on every successful /auth/refresh the old session is replaced
// with a new one (new tokenHash, new expiry).  The previous tokenHash is
// written to `previousTokenHash` for a single-use reuse-detection window —
// if someone presents a token whose hash matches previousTokenHash the whole
// session is immediately revoked (token reuse attack detected).
// ─────────────────────────────────────────────────────────────────────────────

const refreshSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // SHA-256 hash of the current refresh token
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    // SHA-256 hash of the immediately previous token (rotation safety net).
    // Presenting this token triggers full session revocation.
    previousTokenHash: {
      type: String,
      default: null,
      index: true,
    },

    // Absolute expiry — TTL index removes the doc automatically
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },

    isRevoked: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Audit / device info (optional but useful for "sessions" UI)
    userAgent: { type: String, default: "" },
    ipAddress: { type: String, default: "" },
  },
  { timestamps: true }
);

// ─── Static helpers ───────────────────────────────────────────────────────────

// Keyed HMAC — the refresh token's validation rule uses REFRESH_TOKEN_SECRET,
// separate from ACCESS_TOKEN_SECRET used to sign access tokens. A database
// dump alone therefore can't be used to forge a valid refresh token.
refreshSessionSchema.statics.hashToken = function (rawToken) {
  return crypto
    .createHmac("sha256", process.env.REFRESH_TOKEN_SECRET)
    .update(rawToken)
    .digest("hex");
};

refreshSessionSchema.statics.revokeAllForUser = async function (userId, session = null) {
  const opts = session ? { session } : {};
  await this.updateMany(
    { user: userId, isRevoked: false },
    { isRevoked: true },
    opts
  );
};

const RefreshSession = mongoose.model("RefreshSession", refreshSessionSchema);

export default RefreshSession;
