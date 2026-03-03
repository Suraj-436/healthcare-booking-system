/**
 * src/services/apiClient.js
 * ──────────────────────────
 * Central Axios instance used by ALL service modules.
 *
 * Rules:
 * - Components NEVER import axios directly — they import domain services.
 * - Domain services NEVER import axios directly — they import this client.
 * - All cross-cutting concerns (base URL, headers, error normalisation,
 *   request/response logging) live here and nowhere else.
 */

import axios from "axios";
import { API_BASE_URL, IS_DEV } from "../utils/env";

// ── Instance ──────────────────────────────────────────────────────────────────

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10_000, // 10 s — fail fast rather than hang indefinitely
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// ── Request interceptor ───────────────────────────────────────────────────────

apiClient.interceptors.request.use(
  (config) => {
    // Attach auth token if present (placeholder — wire to AuthContext later)
    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (IS_DEV) {
      console.debug(`[API] → ${config.method?.toUpperCase()} ${config.url}`, {
        params: config.params,
        data: config.data,
      });
    }

    return config;
  },
  (error) => {
    console.error("[API] Request setup error:", error);
    return Promise.reject(error);
  }
);

// ── Response interceptor ──────────────────────────────────────────────────────

apiClient.interceptors.response.use(
  (response) => {
    if (IS_DEV) {
      console.debug(
        `[API] ← ${response.status} ${response.config.method?.toUpperCase()} ${response.config.url}`,
        response.data
      );
    }
    return response;
  },
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url ?? "unknown";

    if (IS_DEV) {
      console.error(`[API] ✗ ${status ?? "Network Error"} ${url}`, error?.response?.data);
    }

    // Normalise HTTP error statuses into readable messages before re-throwing.
    // Callers (service functions) can further handle specific codes if needed.
    switch (status) {
      case 400:
        error.userMessage = error?.response?.data?.detail ?? "Invalid request.";
        break;
      case 404:
        error.userMessage = error?.response?.data?.detail ?? "Resource not found.";
        break;
      case 409:
        error.userMessage =
          error?.response?.data?.detail ?? "Conflict: resource already exists.";
        break;
      case 422:
        error.userMessage = "Validation failed. Please check your input.";
        break;
      case 500:
        error.userMessage = "Server error. Please try again later.";
        break;
      default:
        error.userMessage = error?.message ?? "Network error. Check your connection.";
    }

    return Promise.reject(error);
  }
);

export default apiClient;
