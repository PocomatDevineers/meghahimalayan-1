// src/api/cachedClient.js
import api from './axiosInstance.js';
import apiCache from '../utils/apiCache.js';

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

/**
 * Enhanced fetch with caching and automatic token renewal.
 *
 * - Mutations (non-GET) always go through the axios instance so the
 *   response interceptor can silently refresh an expired access token.
 * - GET requests are served from cache when available; cache misses also
 *   go through axios for the same token-renewal benefit.
 */
export async function cachedFetch(endpoint, options = {}, cacheOptions = {}) {
  const {
    ttl = 5 * 60 * 1000,
    skipCache = false,
    credentials: _creds, // ignored — axios handles credentials
    ...axiosOptions
  } = { ...options, ...cacheOptions };

  const url = endpoint.startsWith("http") ? endpoint : `${API_URL}${endpoint}`;
  const method = (axiosOptions.method || "GET").toUpperCase();

  // ── Mutations ──────────────────────────────────────────────────────────────
  if (skipCache || method !== "GET") {
    let body = axiosOptions.body;
    // body may be a JSON string from older callers — parse it back
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { /* leave as string */ }
    }

    const { data } = await api.request({
      method,
      url: endpoint.startsWith("http") ? url : endpoint.replace(API_URL, "") || "/",
      data: body,
      headers: axiosOptions.headers,
    });

    // Invalidate related cache entries on mutations
    const pathParts = endpoint.split("/");
    const resource = pathParts[pathParts.length - 1] || pathParts[pathParts.length - 2];
    apiCache.invalidate(resource);

    return data;
  }

  // ── Cached GETs ────────────────────────────────────────────────────────────
  try {
    return await apiCache.fetch(url, { credentials: "include" }, ttl);
  } catch (response) {
    // apiCache throws the raw Response on cache-miss fetch failures
    if (response instanceof Response) {
      const text = await response.text().catch(() => "");
      throw new Error(`API error ${response.status}: ${text}`);
    }
    throw response;
  }
}

/**
 * Specific cache configurations for different types of data
 */
export const CacheConfig = {
  // Long cache for relatively static data
  PRODUCTS: { ttl: 10 * 60 * 1000 }, // 10 minutes
  CATEGORIES: { ttl: 30 * 60 * 1000 }, // 30 minutes
  FILTERS: { ttl: 15 * 60 * 1000 }, // 15 minutes
  
  // Medium cache for semi-dynamic data
  PRODUCT_DETAILS: { ttl: 5 * 60 * 1000 }, // 5 minutes
  REVIEWS: { ttl: 2 * 60 * 1000 }, // 2 minutes
  
  // Short cache for dynamic data
  CART: { ttl: 30 * 1000 }, // 30 seconds
  ORDERS: { ttl: 1 * 60 * 1000 }, // 1 minute
  
  // No cache for real-time data
  NO_CACHE: { skipCache: true },
};

/**
 * Clear cache when user logs in/out to prevent data leakage
 */
export function clearUserCache() {
  apiCache.invalidate();
}

/**
 * Clear specific resource cache
 */
export function invalidateCache(resource) {
  apiCache.invalidate(resource);
}

/**
 * Get cache statistics for debugging
 */
export function getCacheStats() {
  return apiCache.getStats();
}