/**
 * src/context/AppointmentContext.jsx
 * ────────────────────────────────────
 * Global state for appointments — list, booking, and cancellation.
 *
 * State:
 *   appointments[]   — full list fetched from API
 *   isLoading        — true only on the INITIAL/manual fetch (shows skeleton)
 *   isSyncing        — true during silent background polls (no skeleton shown)
 *   error            — last fetch error message
 *   isSubmitting     — mutation (book / cancel) in flight
 *   lastSyncedAt     — Date of last successful fetch (for "updated X secs ago" UI)
 *
 * Two fetch modes:
 *   refreshAppointments() — full reload, sets isLoading (triggers skeleton/spinner)
 *   silentRefresh()       — background poll, sets isSyncing only (table stays visible)
 */

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createAppointment, deleteAppointment, getAppointments } from "../services";
import { useApp } from "./AppContext";
import { extractApiError } from "../utils/formatters";

const AppointmentContext = createContext(null);

export function AppointmentProvider({ children }) {
  const { notify } = useApp();

  const [appointments,  setAppointments]  = useState([]);
  const [isLoading,     setIsLoading]     = useState(false);
  const [isSyncing,     setIsSyncing]     = useState(false);
  const [error,         setError]         = useState(null);
  const [isSubmitting,  setIsSubmitting]  = useState(false);
  const [lastSyncedAt,  setLastSyncedAt]  = useState(null);

  // ── Full reload (shows skeleton / loading state) ──────────────────────────
  const refreshAppointments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAppointments();
      setAppointments(data);
      setLastSyncedAt(new Date());
    } catch (err) {
      const message = extractApiError(err);
      setError(message);
      notify(message, "error");
    } finally {
      setIsLoading(false);
    }
  }, [notify]);

  // ── Silent background refresh (no skeleton — table stays visible) ─────────
  //
  // Key design choices:
  //   • Does NOT set isLoading — the table renders throughout
  //   • Does NOT show an error toast — a transient network blip on a poll
  //     shouldn't interrupt the user; the error silently clears on next success
  //   • Sets isSyncing so the page can show a subtle indicator (spinning dot)
  //   • Sets lastSyncedAt on success for the "Updated X sec ago" label
  const silentRefresh = useCallback(async () => {
    setIsSyncing(true);
    try {
      const data = await getAppointments();
      setAppointments(data);
      setLastSyncedAt(new Date());
      // If there was a previous error, clear it now that we have fresh data
      setError(null);
    } catch {
      // Swallow — don't surface transient poll errors as toasts or banners
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // ── Book ──────────────────────────────────────────────────────────────────
  const bookAppointment = useCallback(
    async (payload) => {
      setIsSubmitting(true);
      try {
        const appt = await createAppointment(payload);
        setAppointments((prev) => [...prev, appt]);
        setLastSyncedAt(new Date());
        notify(`Appointment booked for ${appt.patient_name}!`, "success");
        return appt;
      } catch (err) {
        const status = err?.response?.status;
        if (status === 409) {
          notify("That time slot is already taken. Please choose a different time.", "error");
        } else if (status === 400) {
          notify(extractApiError(err), "error");
        } else if (status === 404) {
          notify("Selected doctor was not found.", "error");
        } else {
          notify(extractApiError(err), "error");
        }
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [notify]
  );

  // ── Cancel (optimistic local removal) ────────────────────────────────────
  const cancelAppointment = useCallback(
    async (appointmentId) => {
      setIsSubmitting(true);
      try {
        await deleteAppointment(appointmentId);
        setAppointments((prev) => prev.filter((a) => a.id !== appointmentId));
        setLastSyncedAt(new Date());
        notify("Appointment cancelled successfully.", "success");
        return true;
      } catch (err) {
        notify(extractApiError(err), "error");
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [notify]
  );

  // Initial load on mount
  useEffect(() => {
    refreshAppointments();
  }, [refreshAppointments]);

  const value = {
    appointments,
    isLoading,
    isSyncing,
    error,
    isSubmitting,
    lastSyncedAt,
    refreshAppointments,
    silentRefresh,
    bookAppointment,
    cancelAppointment,
  };

  return (
    <AppointmentContext.Provider value={value}>
      {children}
    </AppointmentContext.Provider>
  );
}

export function useAppointments() {
  const ctx = useContext(AppointmentContext);
  if (!ctx) throw new Error("useAppointments must be used within an <AppointmentProvider>");
  return ctx;
}

export default AppointmentContext;
