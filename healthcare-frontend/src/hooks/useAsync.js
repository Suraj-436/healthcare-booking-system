/**
 * src/hooks/useAsync.js
 * ──────────────────────
 * Generic hook that manages loading / data / error state for any async fn.
 *
 * Usage:
 *   const { execute, data, isLoading, error } = useAsync(getDoctors);
 *   await execute({ skip: 0, limit: 10 });
 */

import { useCallback, useState } from "react";

/**
 * @template T
 * @param {(...args: any[]) => Promise<T>} asyncFn  The async function to wrap
 * @param {T | null} [initialData=null]             Initial value for `data`
 * @returns {{
 *   execute: (...args: any[]) => Promise<T | null>,
 *   data: T | null,
 *   isLoading: boolean,
 *   error: string | null,
 *   reset: () => void,
 * }}
 */
export function useAsync(asyncFn, initialData = null) {
  const [data, setData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(
    async (...args) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await asyncFn(...args);
        setData(result);
        return result;
      } catch (err) {
        const message =
          err?.userMessage ?? err?.message ?? "Unexpected error";
        setError(message);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [asyncFn]
  );

  const reset = useCallback(() => {
    setData(initialData);
    setError(null);
    setIsLoading(false);
  }, [initialData]);

  return { execute, data, isLoading, error, reset };
}

export default useAsync;
