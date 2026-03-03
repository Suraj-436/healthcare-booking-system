/**
 * src/hooks/usePageTitle.js
 * ──────────────────────────
 * Sets document.title on mount, restores the default on unmount.
 *
 * Usage:
 *   usePageTitle("Doctors");   // → "Doctors · HealthBook"
 */

import { useEffect } from "react";
import { APP_NAME } from "../utils/env";

/**
 * @param {string} title  Page-specific title fragment
 * @param {string} [separator=" · "]
 */
export function usePageTitle(title, separator = " · ") {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title}${separator}${APP_NAME}` : APP_NAME;
    return () => {
      document.title = previous;
    };
  }, [title, separator]);
}

export default usePageTitle;
