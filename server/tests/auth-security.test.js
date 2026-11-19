import { describe, it, expect, beforeAll, afterAll } from "vitest";
import express from "express";
import cookieParser from "cookie-parser";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

// Secrets used by the modules under test (read at call time).
process.env.NODE_ENV = "test";
process.env.ACCESS_TOKEN_SECRET = "test-access-secret";
process.env.REFRESH_TOKEN_SECRET = "test-refresh-secret";

import User from "../models/userModel.js";
import RefreshSession from "../models/refreshSessionModel.js";
import { sendTokens } from "../utils/jwtToken.js";
import { refreshTokens } from "../controllers/authController.js";
import { logout } from "../controllers/userController.js";
import { verifyUserAuth } from "../middleware/userAuth.js";
import {
  ensureCsrfCookieMiddleware,
  csrfProtection,
} from "../middleware/csrf.js";
import errorMiddleware from "../middleware/error.js";

let mongoServer;

// Minimal app: only the real auth middleware/controllers are under test.
const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(ensureCsrfCookieMiddleware);
app.use(csrfProtection);

app.post("/test/login", async (req, res, next) => {
  try {
    const user = await User.create({
      name: "Test User",
      email: `user-${Date.now()}-${Math.random()}@example.com`,
      password: "secret123",
    });
    await sendTokens(user, 200, res, req);
  } catch (err) {
    next(err);
  }
});

app.post("/api/v1/auth/refresh", refreshTokens);
app.post("/api/v1/logout", logout);
app.get(
  "/api/v1/me",
  verifyUserAuth,
  (req, res) => res.json({ success: true, id: String(req.user._id) })
);
app.use(errorMiddleware);

// ── cookie helpers ───────────────────────────────────────────────────────────
const setCookies = (res) => res.headers["set-cookie"] || [];
const cookieHeader = (res) =>
  setCookies(res).map((c) => c.split(";")[0]).join("; ");
const cookieValue = (res, name) => {
  const entry = setCookies(res).find((c) => c.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.split(";")[0].split("=")[1]) : null;
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer?.stop();
});

describe("Authentication security", () => {
  it("issues two HttpOnly cookies, a CSRF cookie, and no tokens in JSON", async () => {
    const res = await request(app).post("/test/login").expect(200);

    expect(res.body.user).toBeTruthy();
    expect(res.body.accessToken).toBeUndefined();
    expect(res.body.refreshToken).toBeUndefined();

    const names = setCookies(res).map((c) => c.split("=")[0]);
    expect(names).toEqual(
      expect.arrayContaining(["accessToken", "refreshToken", "csrfToken"])
    );
    expect(setCookies(res).find((c) => c.startsWith("accessToken="))).toMatch(
      /HttpOnly/
    );
    expect(setCookies(res).find((c) => c.startsWith("refreshToken="))).toMatch(
      /HttpOnly/
    );

    const refresh = cookieValue(res, "refreshToken");
    const session = await RefreshSession.findOne({
      tokenHash: RefreshSession.hashToken(refresh),
    });
    expect(session).toBeTruthy();
    // Only a hash is stored — never the raw token.
    expect(session.toObject().rawToken).toBeUndefined();
  });

  it("protects refresh with CSRF and rotates both tokens", async () => {
    const login = await request(app).post("/test/login").expect(200);
    const jar = cookieHeader(login);
    const csrf = cookieValue(login, "csrfToken");
    const oldRefresh = cookieValue(login, "refreshToken");

    await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", jar)
      .expect(403); // missing X-CSRF-Token

    const rotated = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", jar)
      .set("X-CSRF-Token", csrf)
      .expect(200);

    const newRefresh = cookieValue(rotated, "refreshToken");
    expect(newRefresh).not.toBe(oldRefresh);
    expect(cookieValue(rotated, "accessToken")).not.toBe(
      cookieValue(login, "accessToken")
    );

    const session = await RefreshSession.findOne({
      tokenHash: RefreshSession.hashToken(newRefresh),
    });
    expect(session.previousTokenHash).toBe(
      RefreshSession.hashToken(oldRefresh)
    );
  });

  it("revokes the session when an old refresh token is replayed", async () => {
    const login = await request(app).post("/test/login").expect(200);
    const csrf = cookieValue(login, "csrfToken");
    const oldRefresh = cookieValue(login, "refreshToken");

    const rotated = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", `refreshToken=${oldRefresh}; csrfToken=${csrf}`)
      .set("X-CSRF-Token", csrf)
      .expect(200);
    const newRefresh = cookieValue(rotated, "refreshToken");

    const replay = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", `refreshToken=${oldRefresh}; csrfToken=${csrf}`)
      .set("X-CSRF-Token", csrf)
      .expect(401);
    expect(replay.body.message).toMatch(/reuse detected/i);

    // The rotated token is dead too — the whole session was revoked.
    await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", `refreshToken=${newRefresh}; csrfToken=${csrf}`)
      .set("X-CSRF-Token", csrf)
      .expect(401);

    const sessions = await RefreshSession.find({ isRevoked: true });
    expect(sessions.length).toBeGreaterThan(0);
  });

  it("rejects the access token as soon as its session is revoked", async () => {
    const login = await request(app).post("/test/login").expect(200);
    const jar = cookieHeader(login);

    await request(app).get("/api/v1/me").set("Cookie", jar).expect(200);

    await RefreshSession.revokeAllForUser(login.body.user._id);

    const denied = await request(app)
      .get("/api/v1/me")
      .set("Cookie", jar)
      .expect(401);
    expect(denied.body.message).toMatch(/revoked/i);
  });

  it("logout revokes the session even though the refresh cookie is not sent to /logout", async () => {
    // A real browser never sends refreshToken to /logout: its cookie path is
    // /api/v1/auth. Only the accessToken (path "/") and csrfToken reach here.
    const login = await request(app).post("/test/login").expect(200);
    const access = cookieValue(login, "accessToken");
    const csrf = cookieValue(login, "csrfToken");

    await request(app)
      .get("/api/v1/me")
      .set("Cookie", `accessToken=${access}; csrfToken=${csrf}`)
      .expect(200);

    await request(app)
      .post("/api/v1/logout")
      .set("Cookie", `accessToken=${access}; csrfToken=${csrf}`)
      .set("X-CSRF-Token", csrf)
      .expect(200);

    const denied = await request(app)
      .get("/api/v1/me")
      .set("Cookie", `accessToken=${access}; csrfToken=${csrf}`)
      .expect(401);
    expect(denied.body.message).toMatch(/revoked/i);
  });

  it("rejects an access token that has no session binding", async () => {
    const login = await request(app).post("/test/login").expect(200);
    const access = cookieValue(login, "accessToken");
    const csrf = cookieValue(login, "csrfToken");

    const jwt = await import("jsonwebtoken");
    const unbound = jwt.default.sign(
      { id: login.body.user._id, role: "user" },
      process.env.ACCESS_TOKEN_SECRET,
      {
        expiresIn: "15m",
        algorithm: "HS256",
        issuer: "megahimalayan",
        audience: "megahimalayan-client",
      }
    );

    await request(app)
      .get("/api/v1/me")
      .set("Cookie", `accessToken=${unbound}; csrfToken=${csrf}`)
      .expect(401);
    expect(access).toBeTruthy();
  });

  it("handles two simultaneous refreshes with the same token safely", async () => {
    const login = await request(app).post("/test/login").expect(200);
    const csrf = cookieValue(login, "csrfToken");
    const refresh = cookieValue(login, "refreshToken");
    const cookie = `refreshToken=${refresh}; csrfToken=${csrf}`;

    const [a, b] = await Promise.all([
      request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", cookie)
        .set("X-CSRF-Token", csrf),
      request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", cookie)
        .set("X-CSRF-Token", csrf),
    ]);

    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([200, 401]);
    // The losing (replayed) request must have revoked the session.
    const session = await RefreshSession.findOne({
      previousTokenHash: RefreshSession.hashToken(refresh),
    });
    expect(session?.isRevoked).toBe(true);
  });
});
