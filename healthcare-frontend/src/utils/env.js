/**
 * src/utils/env.js
 * ─────────────────
 * Single source of truth for environment variables.
 *
 * Normalises Vite's VITE_ prefix with the spec-required REACT_APP_ naming so
 * the rest of the codebase just imports from here and stays portable.
 *
 * Vite exposes env vars on import.meta.env (not process.env).
 * We gracefully fall back so unit tests that don't run through Vite don't crash.
 */

const metaEnv =
  typeof import.meta !== "undefined" && import.meta.env ? import.meta.env : {};

/**
 * Base URL of the FastAPI backend — no trailing slash.
 * Priority: VITE_API_BASE_URL → REACT_APP_API_BASE_URL → localhost fallback
 */
export const API_BASE_URL =
  metaEnv.VITE_API_BASE_URL ||
  metaEnv.REACT_APP_API_BASE_URL ||
  "http://localhost:8000";

/** Application display name */
export const APP_NAME = "HealthBook";

/** Current Vite mode: "development" | "production" | "test" */
export const APP_MODE = metaEnv.MODE || "development";

/** True in development mode */
export const IS_DEV = APP_MODE === "development";

/** True in production mode */
export const IS_PROD = APP_MODE === "production";
