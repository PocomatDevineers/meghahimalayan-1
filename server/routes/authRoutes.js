import express from "express";
import {
  refreshTokens,
  logoutAll,
  getActiveSessions,
} from "../controllers/authController.js";
import { verifyUserAuth } from "../middleware/userAuth.js";

const router = express.Router();

// Public — only the refresh cookie is required (no access token)
router.post("/auth/refresh", refreshTokens);

// Protected — require valid access token
router.post("/auth/logout-all",   verifyUserAuth, logoutAll);
router.get("/auth/sessions",      verifyUserAuth, getActiveSessions);

export default router;
