/**
 * src/utils/formatters.js
 * ────────────────────────
 * Pure, side-effect-free formatting utilities.
 */

/**
 * Format a slot datetime into: "Mon, Feb 26 · 10:00 AM"
 * @param {string|Date} isoString
 * @returns {string}
 */
export function formatSlot(isoString) {
  if (!isoString) return "—";
  const date = typeof isoString === "string" ? new Date(isoString) : isoString;
  if (isNaN(date.getTime())) return "Invalid date";

  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });   // Mon
  const month   = date.toLocaleDateString("en-US", { month: "short" });     // Feb
  const day     = date.toLocaleDateString("en-US", { day: "numeric" });     // 26
  const time    = date.toLocaleTimeString("en-US", {                        // 10:00 AM
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return `${weekday}, ${month} ${day} · ${time}`;
}

/**
 * Format slot into sortable ISO string (used for sort comparisons).
 * @param {string|Date} isoString
 * @returns {string}
 */
export function slotToSortKey(isoString) {
  if (!isoString) return "";
  const date = typeof isoString === "string" ? new Date(isoString) : isoString;
  return isNaN(date.getTime()) ? "" : date.toISOString();
}

/**
 * Format working-hours range: "9:00 AM – 5:00 PM"
 * @param {number} startHour
 * @param {number} endHour
 * @returns {string}
 */
export function formatWorkingHours(startHour, endHour) {
  const fmt = (h) =>
    new Date(2000, 0, 1, h).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  return `${fmt(startHour)} – ${fmt(endHour)}`;
}

/**
 * Capitalise the first letter of every word.
 * @param {string} str
 * @returns {string}
 */
export function titleCase(str) {
  if (!str) return "";
  return str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
}

/**
 * Extract a user-friendly message from an Axios error.
 * @param {import("axios").AxiosError} error
 * @returns {string}
 */
export function extractApiError(error) {
  if (error?.response?.data?.detail) return String(error.response.data.detail);
  if (error?.response?.data?.message) return String(error.response.data.message);
  if (error?.message) return error.message;
  return "An unexpected error occurred. Please try again.";
}

/**
 * Format an integer hour as a 12-hour time string.
 * @param {number} hour  0-23
 * @returns {string} e.g. "9:00 AM", "2:00 PM"
 */
export function formatHour(hour) {
  return new Date(2000, 0, 1, hour).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Build a local ISO-8601 datetime string (no timezone offset) for a
 * date string ("YYYY-MM-DD") and integer hour.
 * The backend expects naive datetime: "2025-03-15T10:00:00"
 *
 * @param {string} dateStr  "YYYY-MM-DD"
 * @param {number} hour     0-23
 * @returns {string}  "YYYY-MM-DDTHH:00:00"
 */
export function buildSlotISO(dateStr, hour) {
  const h = String(hour).padStart(2, "0");
  return `${dateStr}T${h}:00:00`;
}

/**
 * Today's date as a "YYYY-MM-DD" string (local timezone), for use as
 * the min attribute on <input type="date">.
 * @returns {string}
 */
export function todayDateString() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
