/**
 * src/context/AppContext.jsx
 * ───────────────────────────
 * Global application context.
 *   - Toast notifications (success / error / info / warning)
 *   - Global loading overlay flag
 *
 * Toasts carry an `exiting` flag that triggers CSS exit animation
 * before the item is removed from the array — giving Toast components
 * time to animate out before unmounting.
 *
 * Usage:
 *   const { notify, setGlobalLoading } = useApp();
 *   notify("Doctor saved!", "success");
 *   notify("Something failed", "error", 6000);
 */

import { createContext, useCallback, useContext, useRef, useState } from "react";

const AppContext = createContext(null);

const DEFAULT_DURATION = 4500;
const EXIT_ANIMATION_MS = 320; // must match CSS .toastExiting animation duration

export function AppProvider({ children }) {
  const [toasts, setToasts]           = useState([]);
  const [isGlobalLoading, setGlobalLoading] = useState(false);
  const toastIdRef  = useRef(0);
  const timersRef   = useRef({}); // id → timeoutId

  /**
   * Begin the two-phase dismiss: mark exiting → wait for animation → remove.
   * @param {number} id
   */
  const dismissToast = useCallback((id) => {
    // Phase 1 — add "exiting" flag to trigger CSS out-animation
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
    );
    // Phase 2 — remove after animation duration
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      delete timersRef.current[id];
    }, EXIT_ANIMATION_MS);
  }, []);

  /**
   * Show a toast notification.
   * @param {string} message
   * @param {"success"|"error"|"info"|"warning"} [type="info"]
   * @param {number} [duration=4500] ms before auto-dismiss; 0 = sticky
   */
  const notify = useCallback(
    (message, type = "info", duration = DEFAULT_DURATION) => {
      const id = ++toastIdRef.current;
      setToasts((prev) => [...prev, { id, message, type, exiting: false, duration }]);

      if (duration > 0) {
        timersRef.current[id] = setTimeout(() => dismissToast(id), duration);
      }
    },
    [dismissToast]
  );

  /**
   * Pause auto-dismiss timer (e.g. on hover).
   */
  const pauseToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
  }, []);

  /**
   * Resume auto-dismiss timer with a shorter remaining duration.
   */
  const resumeToast = useCallback(
    (id) => {
      const toast = toasts.find((t) => t.id === id);
      if (!toast) return;
      timersRef.current[id] = setTimeout(() => dismissToast(id), 1500);
    },
    [toasts, dismissToast]
  );

  const value = {
    toasts,
    notify,
    dismissToast,
    pauseToast,
    resumeToast,
    isGlobalLoading,
    setGlobalLoading,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within an <AppProvider>");
  return ctx;
}

export default AppContext;
