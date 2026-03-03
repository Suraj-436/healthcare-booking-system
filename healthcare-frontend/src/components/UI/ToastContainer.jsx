/**
 * src/components/UI/ToastContainer.jsx
 * ──────────────────────────────────────
 * Reusable global toast notification stack.
 *
 * Features:
 * - success / error / warning / info variants with distinct iconography
 * - Progress bar that counts down the auto-dismiss duration
 * - Smooth slide-in / slide-out CSS animations (no JS animation library needed)
 * - Pause on hover — timer and progress bar stop while mouse is over toast
 * - Manual × dismiss button
 * - Max 5 toasts stacked; oldest pushed out first
 * - Portal renders into document.body
 * - Fully accessible: role="alert" + aria-live regions
 *
 * Consumes:  AppContext → { toasts, dismissToast, pauseToast, resumeToast }
 */

import { createPortal } from "react-dom";
import { useApp } from "../../context/AppContext";
import styles from "./ToastContainer.module.css";

// ── Icon map ──────────────────────────────────────────────────────────────────

function SuccessIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18">
      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18">
      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
    </svg>
  );
}

const ICONS = { success: SuccessIcon, error: ErrorIcon, warning: WarningIcon, info: InfoIcon };

// ── Single toast ──────────────────────────────────────────────────────────────

function Toast({ toast }) {
  const { dismissToast, pauseToast, resumeToast } = useApp();
  const Icon = ICONS[toast.type] ?? InfoIcon;

  return (
    <div
      className={`${styles.toast} ${styles[toast.type]} ${toast.exiting ? styles.toastExiting : ""}`}
      role={toast.type === "error" ? "alert" : "status"}
      aria-live={toast.type === "error" ? "assertive" : "polite"}
      aria-atomic="true"
      onMouseEnter={() => pauseToast(toast.id)}
      onMouseLeave={() => resumeToast(toast.id)}
    >
      {/* Left accent bar */}
      <div className={styles.accentBar} aria-hidden="true" />

      {/* Icon */}
      <div className={styles.iconWrap} aria-hidden="true">
        <Icon />
      </div>

      {/* Message */}
      <p className={styles.message}>{toast.message}</p>

      {/* Dismiss */}
      <button
        className={styles.dismissBtn}
        onClick={() => dismissToast(toast.id)}
        aria-label="Dismiss notification"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" width="14" height="14" aria-hidden="true">
          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </button>

      {/* Progress bar (runs for toast.duration ms, pauses on hover via CSS animation-play-state) */}
      {toast.duration > 0 && !toast.exiting && (
        <div
          className={styles.progress}
          style={{ animationDuration: `${toast.duration}ms` }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

// ── Container (max 5 newest) ──────────────────────────────────────────────────

function ToastContainer() {
  const { toasts } = useApp();

  // Show max 5; if more, drop the oldest non-exiting ones
  const visible = toasts.slice(-5);

  if (visible.length === 0) return null;

  return createPortal(
    <div className={styles.container} aria-label="Notifications">
      {visible.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>,
    document.body
  );
}

export default ToastContainer;
