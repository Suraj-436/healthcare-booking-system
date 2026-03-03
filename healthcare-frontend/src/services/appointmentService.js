/**
 * src/services/appointmentService.js
 * ────────────────────────────────────
 * All API calls related to /appointments.
 *
 * Backend contract (FastAPI):
 *   GET    /appointments/        → AppointmentResponse[] (200)
 *   POST   /appointments/        → AppointmentResponse   (201)
 *   DELETE /appointments/{id}    → AppointmentDeleteResponse (200)
 *
 * Components never import apiClient or axios directly — always use this module.
 */

import apiClient from "./apiClient";

/**
 * Fetch all appointments.
 * @param {{ skip?: number; limit?: number }} [params]
 * @returns {Promise<AppointmentResponse[]>}
 */
export async function getAppointments({ skip = 0, limit = 200 } = {}) {
  const res = await apiClient.get("/appointments/", { params: { skip, limit } });
  return res.data;
}

/**
 * Book a new appointment.
 * @param {{ doctor_id: number; patient_name: string; slot: string }} payload
 * @returns {Promise<AppointmentResponse>}
 * @throws {AxiosError} 400 slot outside working hours
 * @throws {AxiosError} 404 doctor not found
 * @throws {AxiosError} 409 slot already booked
 */
export async function createAppointment(payload) {
  const res = await apiClient.post("/appointments/", payload);
  return res.data;
}

/**
 * Cancel (delete) an appointment by ID.
 * @param {number} appointmentId
 * @returns {Promise<AppointmentDeleteResponse>}
 * @throws {AxiosError} 404 appointment not found
 */
export async function deleteAppointment(appointmentId) {
  const res = await apiClient.delete(`/appointments/${appointmentId}`);
  return res.data;
}

// ── JSDoc typedefs ─────────────────────────────────────────────────────────────

/**
 * @typedef {Object} AppointmentResponse
 * @property {number} id
 * @property {number} doctor_id
 * @property {string} patient_name
 * @property {string} slot  ISO-8601 datetime string
 */

/**
 * @typedef {Object} AppointmentDeleteResponse
 * @property {string} message
 * @property {AppointmentResponse} cancelled
 */
