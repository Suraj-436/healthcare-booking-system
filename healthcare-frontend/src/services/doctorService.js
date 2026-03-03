/**
 * src/services/doctorService.js
 * ──────────────────────────────
 * All API calls related to /doctors.
 *
 * Every function:
 *   - Returns the unwrapped response data (not the full Axios response).
 *   - Throws on error — callers handle via try/catch or the global context.
 *   - Is independently importable for tree-shaking.
 *
 * Backend contract (FastAPI):
 *   POST   /doctors/        → DoctorResponse (201)
 *   GET    /doctors/        → DoctorResponse[] (200)
 */

import apiClient from "./apiClient";

/**
 * Fetch all doctors with optional pagination.
 *
 * @param {{ skip?: number; limit?: number }} [params]
 * @returns {Promise<DoctorResponse[]>}
 */
export async function getDoctors({ skip = 0, limit = 100 } = {}) {
  const res = await apiClient.get("/doctors/", { params: { skip, limit } });
  return res.data;
}

/**
 * Register a new doctor.
 *
 * @param {{ name: string; specialization: string; start_hour: number; end_hour: number }} payload
 * @returns {Promise<DoctorResponse>}
 */
export async function createDoctor(payload) {
  const res = await apiClient.post("/doctors/", payload);
  return res.data;
}

// ── JSDoc typedefs (mirrors Pydantic schemas) ─────────────────────────────────

/**
 * @typedef {Object} DoctorResponse
 * @property {number} id
 * @property {string} name
 * @property {string} specialization
 * @property {number} start_hour
 * @property {number} end_hour
 */
