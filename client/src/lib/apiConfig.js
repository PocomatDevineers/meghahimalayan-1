/**
 * Centralized API configuration.
 *
 * - BASE_URL is read from VITE_API_URL env var, with a sensible default.
 * - Returns a pre-configured axios instance (withCredentials: true, CSRF-ready).
 *   Import this instance directly wherever you need API calls.
 */

export const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

// Pre-configured axios instance — use this in server-facing API calls.
import axios from "axios";
import { getCsrfToken } from "../utils/csrfToken.js";

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getAxiosCsrfToken() {
  return getCsrfToken();
}
