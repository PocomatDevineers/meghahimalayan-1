import "dotenv/config";                        // must be first — loads .env before anything else
import { createServer } from "http";
import express from "express";
import compression from "compression";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import connectDB from "./config/db.js";
import HandleError from "./utils/handleError.js";
import errorMiddleware from "./middleware/error.js";
import {
  ensureCsrfCookieMiddleware,
  csrfProtection,
} from "./middleware/csrf.js";
import { initSocket } from "./socket/socket.js";
import { startNewArrivalsJob } from "./cron/newArrivalsJob.js";

// ── Route imports ─────────────────────────────────────────────────────────────
import userRoutes         from "./routes/userRoutes.js";
import productRoutes      from "./routes/productRoutes.js";
import orderRoutes        from "./routes/orderRoutes.js";
import invoiceRoutes      from "./routes/invoiceRoutes.js";
import cartRoutes         from "./routes/cartRoutes.js";
import couponRoutes       from "./routes/couponRoutes.js";
import contactRoutes      from "./routes/contactRoutes.js";
import analyticsRoutes    from "./routes/analyticsRoutes.js";
import socialAuthRoutes   from "./routes/socialAuthRoutes.js";
import authRoutes         from "./routes/authRoutes.js";
import returnRoutes       from "./routes/returnRoutes.js";
import rewardRoutes from "./routes/rewards.routes.js"
import paymentRoutes from "./routes/paymentRoutes.js"
import notificationRoutes from "./routes/notificationRoutes.js";
import businessSettingsRoutes from "./routes/businessSettingsRoutes.js";
import MediaLibraryRoutes from "./routes/MediaLibraryRoutes.js";

// Performance monitoring
import { performanceLogger, memoryMonitor } from "./middleware/performance.js";

// ─────────────────────────────────────────────────────────────────────────────
// ENV VALIDATION
// Fail fast if critical variables are missing.
// ─────────────────────────────────────────────────────────────────────────────
const required = ["MONGODB_URI", "ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"];
required.forEach((key) => {
  if (!process.env[key]) {
    console.error(`FATAL: Missing required environment variable: ${key}`);
    process.exit(1);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// EXPRESS APP
// ─────────────────────────────────────────────────────────────────────────────
const app = express();

// ── Security headers ──────────────────────────────────────────────────────────
// crossOriginResourcePolicy: false allows images served from Cloudinary to load
// in the browser without being blocked by CORP headers.
app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);

// ── Response compression ──────────────────────────────────────────────────────
// Compress responses to reduce bandwidth usage
app.use(compression({
  filter: (req, res) => {
    // Don't compress responses with this request header
    if (req.headers['x-no-compression']) {
      return false
    }
    // Use compression filter function
    return compression.filter(req, res)
  },
  level: 6, // Go od balance between compression ratio and CPU usage
  threshold: 1024, // Only compress responses larger than 1KB
}));

// ── ETag support for better caching ──────────────────────────────────────────
app.set('etag', 'strong'); // Generate strong ETags

// ── CORS ──────────────────────────────────────────────────────────────────────
// Comma-separated allowlist of trusted frontends. Never use "*" with cookies.
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Non-browser clients (curl, server-to-server) send no Origin header.
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false); // no ACAO header → browser blocks it
    },
    credentials: true,   // required for httpOnly cookie auth
    methods:     ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Idempotency-Key",
      "X-CSRF-Token",
    ],
  })
);

// ── Body parsers ──────────────────────────────────────────────────────────────
// 1 MB JSON body limit; file uploads go through multer separately (avatar
// base64 payloads are capped in updateProfile). Prevents large-payload DoS.
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// ── Cookie parser ─────────────────────────────────────────────────────────────
app.use(cookieParser());

// ── CSRF protection ───────────────────────────────────────────────────────────
// Issue the double-submit cookie, then verify it on every state-changing
// request that carries an auth cookie.
app.use(ensureCsrfCookieMiddleware);
app.use(csrfProtection);

// ── Performance monitoring ───────────────────────────────────────────────────
app.use(performanceLogger);
if (process.env.NODE_ENV === 'development') {
  app.use(memoryMonitor);
}

// ── HTTP request logger (development only) ────────────────────────────────────
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// ── NoSQL injection sanitization ─────────────────────────────────────────────
// express-mongo-sanitize v2 is incompatible with Express 5 (req.query is a
// read-only getter in Express 5). We sanitize req.body manually instead,
// which is where injection attacks arrive in JSON API requests.
const sanitizeValue = (value) => {
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete value[key];
      } else {
        sanitizeValue(value[key]);
      }
    }
  }
  return value;
};

app.use((req, res, next) => {
  if (req.body) sanitizeValue(req.body);
  next();
});

// ── Rate limiting ─────────────────────────────────────────────────────────────
// Applied only to auth endpoints to prevent brute-force and credential stuffing.
// Per-email in-process store: tracks failed attempts keyed by email, with
// exponential backoff and a generic (non-revealing) 401 response.
const emailFailed = new Map(); // email -> { failures: number, lastMs: number }

function isEmailRateLimited(email) {
  const entry = emailFailed.get(email);
  if (!entry) return false;
  const { failures, lastMs } = entry;
  const window = 15 * 60 * 1000;
  // Exponential backoff: after 5 failures in window, throttle
  if (failures >= 5 && Date.now() - lastMs < window) {
    return true;
  }
  // Reset after window expires
  if (Date.now() - lastMs > window) {
    emailFailed.delete(email);
    return false;
  }
  return false;
}

function recordEmailFailure(email) {
  const entry = emailFailed.get(email) || { failures: 0, lastMs: 0 };
  entry.failures += 1;
  entry.lastMs = Date.now();
  emailFailed.set(email, entry);
}

function clearEmailFailure(email) {
  emailFailed.delete(email);
}

// Per-email rate-limiting middleware
function emailLimiter(req, res, next) {
  const email = req.body?.email?.toString().trim() || '';
  if (!email) return next(); // no email in body → skip
  if (isEmailRateLimited(email)) {
    return res.status(401).json({
      success: false,
      message: "Invalid credentials.",
    });
  }
  next();
}

// General API limiter — loose ceiling to catch runaway clients
const apiLimiter = rateLimit({
  windowMs:        60 * 1000,   // 1 minute
  max:             300,          // 300 requests per minute per IP
  standardHeaders: true,
  legacyHeaders:   false,
  message: {
    success: false,
    message: "Too many requests. Please slow down.",
  },
});

// Auth limiter — 20 attempts per 15 min per IP (brute-force protection)
const authLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             20,
  standardHeaders: true,
  legacyHeaders:   false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

app.use("/api/v1/register",        authLimiter, emailLimiter);
app.use("/api/v1/login",           authLimiter, emailLimiter);
app.use("/api/v1/password/forgot", authLimiter, emailLimiter);
// Refresh endpoint gets its own tight limiter — 10 rotations per 15 min is
// generous for normal use; anything more is likely abuse or a runaway loop.
const refreshLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             10,
  standardHeaders: true,
  legacyHeaders:   false,
  message: {
    success: false,
    message: "Too many token refresh attempts. Please log in again.",
  },
});
app.use("/api/v1/auth/refresh",    refreshLimiter);
app.use("/api/",                   apiLimiter);

// ─────────────────────────────────────────────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Mega Himalaya API is running",
    environment: process.env.NODE_ENV,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// API ROUTES  — all prefixed with /api/v1
// ─────────────────────────────────────────────────────────────────────────────
app.use("/api/v1", userRoutes);
app.use("/api/v1", authRoutes);
app.use("/api/v1", productRoutes);
app.use("/api/v1", orderRoutes);
app.use("/api/v1/invoice", invoiceRoutes);
app.use("/api/v1", cartRoutes);
app.use("/api/v1", couponRoutes);
app.use("/api/v1", contactRoutes);
app.use("/api/v1", analyticsRoutes);
app.use("/api/v1", socialAuthRoutes);
app.use("/api/v1", returnRoutes);
app.use("/api/v1", notificationRoutes);
app.use("/api/v1", rewardRoutes)
app.use("/api/v1",paymentRoutes)
app.use("/api/v1", businessSettingsRoutes)
app.use("/api/v1", MediaLibraryRoutes)
// ─────────────────────────────────────────────────────────────────────────────
// 404 — catch-all for unmatched routes
// ─────────────────────────────────────────────────────────────────────────────
app.use((req, res, next) => {
  next(new HandleError(`Cannot ${req.method} ${req.originalUrl}`, 404));
});

// ─────────────────────────────────────────────────────────────────────────────
// CENTRALIZED ERROR HANDLER  — must be last
// ─────────────────────────────────────────────────────────────────────────────
app.use(errorMiddleware);

// ─────────────────────────────────────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    const httpServer = createServer(app);
    initSocket(httpServer);

    // ── New Arrivals marketing email cron ──────────────────────────────────
    startNewArrivalsJob();

    const server = httpServer.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    });

    // ── Graceful shutdown ─────────────────────────────────────────────────────
    const shutdown = (signal) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(() => {
        console.log("HTTP server closed.");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT",  () => shutdown("SIGINT"));

    // Catch unhandled promise rejections (e.g. DB queries that weren't awaited)
    process.on("unhandledRejection", (err) => {
      console.error(`Unhandled Rejection: ${err.message}`);
      server.close(() => process.exit(1));
    });

  } catch (err) {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
};

startServer();
