/**
 * src/components/UI/ConfirmModal.jsx
 * ────────────────────────────────────
 * Reusable confirmation modal for destructive actions.
 * Replaces window.confirm() entirely — no browser dialogs.
 *
 * Usage:
 *   <ConfirmModal
 *     isOpen={isOpen}
 *     onClose={() => setOpen(false)}
 *     onConfirm={handleDelete}
 *     title="Cancel Appointment?"
 *     description="This action cannot be undone."
 *     confirmLabel="Yes, Cancel It"
 *     isLoading={isSubmitting}
 *   />
 */

import Modal from "./Modal";
import styles from "./ConfirmModal.module.css";

/**
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   onConfirm: () => void | Promise<void>,
 *   title?: string,
 *   description?: string,
 *   detail?: React.ReactNode,
 *   confirmLabel?: string,
 *   cancelLabel?: string,
 *   variant?: "danger" | "warning",
 *   isLoading?: boolean,
 * }} props
 */
function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Are you sure?",
  description = "This action cannot be undone.",
  detail,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  isLoading = false,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div className={styles.content}>

        {/* Icon */}
        <div className={`${styles.iconWrap} ${styles[variant]}`}>
          {variant === "danger" ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          )}
        </div>

        <p className={styles.description}>{description}</p>

        {/* Optional detail block — e.g. appointment summary */}
        {detail && <div className={styles.detail}>{detail}</div>}

        {/* Actions */}
        <div className={styles.actions}>
          <button
            className={styles.cancelBtn}
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelLabel}
          </button>
          <button
            className={`${styles.confirmBtn} ${styles[variant]}`}
            onClick={onConfirm}
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? (
              <span className={styles.loadingLabel}>
                <span className={styles.btnSpinner} />
                Processing…
              </span>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default ConfirmModal;
