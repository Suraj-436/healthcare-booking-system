/**
 * src/context/DoctorContext.jsx
 * ──────────────────────────────
 * Global state for the doctor list.
 *
 * Rationale: multiple pages (DoctorList, BookAppointment) need the same
 * doctor data. Fetching it once here avoids redundant API calls and prop-
 * drilling through the router tree.
 *
 * Usage:
 *   const { doctors, isLoading, error, refreshDoctors } = useDoctors();
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getDoctors, createDoctor } from "../services";
import { useApp } from "./AppContext";
import { extractApiError } from "../utils/formatters";

// ── Context ───────────────────────────────────────────────────────────────────

const DoctorContext = createContext(null);

// ── Provider ──────────────────────────────────────────────────────────────────

/**
 * @param {{ children: React.ReactNode }} props
 */
export function DoctorProvider({ children }) {
  const { notify } = useApp();

  const [doctors, setDoctors] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  /** Fetch (or re-fetch) the full doctor list from the API */
  const refreshDoctors = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDoctors();
      setDoctors(data);
    } catch (err) {
      const message = extractApiError(err);
      setError(message);
      notify(message, "error");
    } finally {
      setIsLoading(false);
    }
  }, [notify]);

  /**
   * Add a doctor via the API and append to local state on success.
   *
   * @param {{ name: string; specialization: string; start_hour: number; end_hour: number }} payload
   * @returns {Promise<DoctorResponse|null>} The created doctor, or null on failure
   */
  const addDoctor = useCallback(
    async (payload) => {
      try {
        const newDoctor = await createDoctor(payload);
        setDoctors((prev) => [...prev, newDoctor]);
        notify(`Dr. ${newDoctor.name} added successfully!`, "success");
        return newDoctor;
      } catch (err) {
        const message = extractApiError(err);
        notify(message, "error");
        return null;
      }
    },
    [notify]
  );

  // Load doctors on mount
  useEffect(() => {
    refreshDoctors();
  }, [refreshDoctors]);

  const value = {
    doctors,
    isLoading,
    error,
    refreshDoctors,
    addDoctor,
  };

  return <DoctorContext.Provider value={value}>{children}</DoctorContext.Provider>;
}

// ── Hook ──────────────────────────────────────────────────────────────────────

/**
 * Access the doctor list and actions. Must be used within <DoctorProvider>.
 * @returns {{ doctors, isLoading, error, refreshDoctors, addDoctor }}
 */
export function useDoctors() {
  const ctx = useContext(DoctorContext);
  if (!ctx) {
    throw new Error("useDoctors must be used within a <DoctorProvider>");
  }
  return ctx;
}

export default DoctorContext;
