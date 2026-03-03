/**
 * src/hooks/useForm.js
 * ─────────────────────
 * Lightweight controlled-form hook with validation support.
 * Avoids a full form library dependency for straightforward forms.
 *
 * Usage:
 *   const { values, errors, handleChange, handleSubmit, reset } = useForm({
 *     initialValues: { name: "", email: "" },
 *     validate: (v) => {
 *       const e = {};
 *       if (!v.name) e.name = "Name is required";
 *       return e;
 *     },
 *     onSubmit: async (values) => { ... },
 *   });
 */

import { useCallback, useState } from "react";

/**
 * @template T
 * @param {{
 *   initialValues: T,
 *   validate?: (values: T) => Partial<Record<keyof T, string>>,
 *   onSubmit?: (values: T) => Promise<void> | void,
 * }} options
 */
export function useForm({ initialValues, validate, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touched, setTouched] = useState({});

  /** Handle any <input>, <select>, or <textarea> change */
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    setValues((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    // Clear the error for the field being edited
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }, []);

  /** Mark a field as touched on blur (used to show validation state) */
  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    if (validate) {
      const result = validate(values);
      setErrors((prev) => ({ ...prev, [name]: result[name] }));
    }
  }, [validate, values]);

  /** Programmatically set a single field value */
  const setValue = useCallback((name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  }, []);

  /** Run validation and call onSubmit if clean */
  const handleSubmit = useCallback(
    async (e) => {
      if (e?.preventDefault) e.preventDefault();

      // Mark all fields as touched so all errors appear
      const allTouched = Object.keys(initialValues).reduce(
        (acc, k) => ({ ...acc, [k]: true }),
        {}
      );
      setTouched(allTouched);

      if (validate) {
        const validationErrors = validate(values);
        if (Object.keys(validationErrors).length > 0) {
          setErrors(validationErrors);
          return;
        }
      }

      if (onSubmit) {
        setIsSubmitting(true);
        try {
          await onSubmit(values);
        } finally {
          setIsSubmitting(false);
        }
      }
    },
    [initialValues, onSubmit, validate, values]
  );

  /** Reset form to initial state */
  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  return {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    setValue,
    handleSubmit,
    reset,
  };
}

export default useForm;
