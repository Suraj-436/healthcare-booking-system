/**
 * src/components/UI/Spinner.jsx
 * ──────────────────────────────
 * Reusable loading spinner with three size variants and an optional
 * full-page overlay mode.
 *
 * Usage:
 *   <Spinner />                          — inline md spinner
 *   <Spinner size="lg" />                — large inline spinner
 *   <Spinner fullPage label="Saving…" /> — centered overlay with label
 */

import styles from "./Spinner.module.css";

/**
 * @param {{
 *   size?: "sm" | "md" | "lg";
 *   label?: string;
 *   fullPage?: boolean;
 *   showLabel?: boolean;
 * }} props
 */
function Spinner({ size = "md", label = "Loading…", fullPage = false, showLabel = false }) {
  const ring = (
    <div className={`${styles.wrapper} ${styles[size]}`} role="status" aria-label={label}>
      <svg
        className={styles.svg}
        viewBox="0 0 50 50"
        aria-hidden="true"
      >
        {/* Background track */}
        <circle className={styles.track} cx="25" cy="25" r="20" fill="none" strokeWidth="4" />
        {/* Animated arc */}
        <circle className={styles.arc}  cx="25" cy="25" r="20" fill="none" strokeWidth="4"
          strokeDasharray="80 46" strokeLinecap="round" />
      </svg>
      <span className={styles.srOnly}>{label}</span>
      {showLabel && <span className={styles.labelText}>{label}</span>}
    </div>
  );

  if (fullPage) {
    return (
      <div className={styles.fullPage} aria-live="polite">
        <div className={styles.fullPageInner}>
          {ring}
          {label && <p className={styles.fullPageLabel}>{label}</p>}
        </div>
      </div>
    );
  }

  return ring;
}

export default Spinner;
