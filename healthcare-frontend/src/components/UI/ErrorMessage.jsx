/**
 * src/components/UI/ErrorMessage.jsx
 * ────────────────────────────────────
 * Inline error state display for failed data fetches.
 */

import styles from "./ErrorMessage.module.css";

/**
 * @param {{ message: string; onRetry?: () => void }} props
 */
function ErrorMessage({ message, onRetry }) {
  return (
    <div className={styles.wrapper} role="alert">
      <span className={styles.icon}>⚠</span>
      <p className={styles.message}>{message}</p>
      {onRetry && (
        <button className={styles.retryBtn} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export default ErrorMessage;
