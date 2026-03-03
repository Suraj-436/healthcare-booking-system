/**
 * src/hooks/usePolling.js
 * ────────────────────────
 * Reusable interval-based polling hook.
 *
 * Design decisions:
 *   • Stores the callback in a ref so the interval closure always calls
 *     the latest version without needing to re-register (avoids stale closure
 *     bugs that would happen if `callback` were a direct `setInterval` dep).
 *   • The interval is NOT started until the component is mounted AND `enabled`
 *     is true. It is cleaned up on unmount or when `enabled` flips to false.
 *   • `paused` lets callers temporarily halt polling (e.g. during mutations)
 *     without clearing the interval — the tick fires but is a no-op.
 *   • The first poll fires after one full `intervalMs`, not immediately (the
 *     caller is responsible for the initial data load).
 *
 * Usage:
 *   usePolling(silentRefresh, 20_000, { enabled: true, paused: isSubmitting });
 *
 * @param {() => void | Promise<void>} callback   Function to call on each tick
 * @param {number}                     intervalMs  Milliseconds between ticks
 * @param {{ enabled?: boolean; paused?: boolean }} [options]
 */

import { useEffect, useRef } from "react";

export function usePolling(callback, intervalMs, { enabled = true, paused = false } = {}) {
  // Always hold the latest callback without re-triggering the effect
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Also hold the latest `paused` value inside the interval closure
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!enabled) return;

    const id = setInterval(() => {
      if (!pausedRef.current) {
        callbackRef.current();
      }
    }, intervalMs);

    // Cleanup: clear interval when component unmounts or `enabled` becomes false
    return () => clearInterval(id);
  }, [enabled, intervalMs]); // intentionally excludes callback and paused (handled via refs)
}

export default usePolling;
