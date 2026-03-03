/**
 * src/components/UI/Modal.jsx
 * ────────────────────────────
 * Accessible, animated modal dialog.
 *
 * Features:
 * - Focus trap (Tab/Shift+Tab cycles within modal)
 * - Escape key closes
 * - Click-outside-overlay closes
 * - aria-modal + role="dialog" for screen readers
 * - Smooth enter/exit animations via CSS
 * - Portal renders into document.body to escape stacking contexts
 *
 * Usage:
 *   <Modal isOpen={isOpen} onClose={handleClose} title="Add Doctor" size="md">
 *     <p>Content here</p>
 *   </Modal>
 */

import { useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styles from "./Modal.module.css";

const FOCUSABLE = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * @param {{
 *   isOpen: boolean,
 *   onClose: () => void,
 *   title: string,
 *   children: React.ReactNode,
 *   size?: "sm" | "md" | "lg",
 *   hideHeader?: boolean,
 * }} props
 */
function Modal({ isOpen, onClose, title, children, size = "md", hideHeader = false }) {
  const overlayRef = useRef(null);
  const panelRef = useRef(null);

  // ── Escape key ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);

  // ── Body scroll lock ────────────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // ── Focus trap ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    // Auto-focus the panel on open
    const panel = panelRef.current;
    if (!panel) return;
    const firstFocusable = panel.querySelectorAll(FOCUSABLE)[0];
    if (firstFocusable) firstFocusable.focus();

    const handleTab = (e) => {
      if (e.key !== "Tab") return;
      const focusable = [...panel.querySelectorAll(FOCUSABLE)];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleTab);
    return () => document.removeEventListener("keydown", handleTab);
  }, [isOpen]);

  // ── Click outside ──────────────────────────────────────────────────────────
  const handleOverlayClick = useCallback((e) => {
    if (e.target === overlayRef.current) onClose();
  }, [onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className={styles.overlay}
      onClick={handleOverlayClick}
      aria-modal="true"
      role="dialog"
      aria-label={title}
    >
      <div
        ref={panelRef}
        className={`${styles.panel} ${styles[size]}`}
        tabIndex={-1}
      >
        {!hideHeader && (
          <div className={styles.header}>
            <h2 className={styles.title}>{title}</h2>
            <button
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close dialog"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        )}
        <div className={styles.body}>{children}</div>
      </div>
    </div>,
    document.body
  );
}

export default Modal;
