/**
 * src/components/Doctors/AddDoctorForm.jsx
 * ──────────────────────────────────────────
 * Controlled form for creating a new doctor.
 * All validation is inline — no alert() calls.
 *
 * Validation rules:
 *   name          — required, min 3 chars
 *   specialization — required
 *   start_hour    — required, integer 0–23
 *   end_hour      — required, integer 0–23, must be > start_hour
 */

import { useState } from "react";
import { useDoctors } from "../../context/DoctorContext";
import styles from "./AddDoctorForm.module.css";

// ── Validation ────────────────────────────────────────────────────────────────

function validate(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = "Name is required.";
  } else if (values.name.trim().length < 3) {
    errors.name = "Name must be at least 3 characters.";
  }

  if (!values.specialization.trim()) {
    errors.specialization = "Specialization is required.";
  }

  const start = parseInt(values.start_hour, 10);
  const end = parseInt(values.end_hour, 10);

  if (values.start_hour === "") {
    errors.start_hour = "Start hour is required.";
  } else if (isNaN(start) || start < 0 || start > 23) {
    errors.start_hour = "Start hour must be between 0 and 23.";
  }

  if (values.end_hour === "") {
    errors.end_hour = "End hour is required.";
  } else if (isNaN(end) || end < 0 || end > 23) {
    errors.end_hour = "End hour must be between 0 and 23.";
  } else if (!isNaN(start) && end <= start) {
    errors.end_hour = "End hour must be greater than start hour.";
  }

  return errors;
}

// ── Component ─────────────────────────────────────────────────────────────────

const INITIAL = { name: "", specialization: "", start_hour: "", end_hour: "" };

const SPECIALIZATIONS = [
  "Cardiology", "Neurology", "Orthopedics", "Pediatrics",
  "Dermatology", "Oncology", "Psychiatry", "Radiology",
  "General Practice", "Gynecology", "Ophthalmology", "Other",
];

/**
 * @param {{ onSuccess: () => void; onCancel: () => void }} props
 */
function AddDoctorForm({ onSuccess, onCancel }) {
  const { addDoctor } = useDoctors();

  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    // Clear error for the field being edited (if it was touched)
    if (touched[name]) {
      const updated = { ...values, [name]: value };
      const newErrors = validate(updated);
      setErrors((prev) => ({ ...prev, [name]: newErrors[name] }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const fieldErrors = validate(values);
    setErrors((prev) => ({ ...prev, [name]: fieldErrors[name] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all touched + run full validation
    setTouched({ name: true, specialization: true, start_hour: true, end_hour: true });
    const allErrors = validate(values);
    setErrors(allErrors);

    if (Object.keys(allErrors).length > 0) return;

    setIsSubmitting(true);
    const result = await addDoctor({
      name: values.name.trim(),
      specialization: values.specialization.trim(),
      start_hour: parseInt(values.start_hour, 10),
      end_hour: parseInt(values.end_hour, 10),
    });
    setIsSubmitting(false);

    if (result) {
      onSuccess();
    }
    // On error, addDoctor already triggers a toast via context
  };

  // ── Field render helper ──────────────────────────────────────────────────

  const fieldClass = (name) =>
    `${styles.input} ${touched[name] && errors[name] ? styles.inputError : ""} ${touched[name] && !errors[name] && values[name] !== "" ? styles.inputValid : ""}`;

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.form}>

      {/* Name */}
      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="doctor-name">
          Full Name <span className={styles.required}>*</span>
        </label>
        <input
          id="doctor-name"
          name="name"
          type="text"
          className={fieldClass("name")}
          value={values.name}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder="e.g. Dr. Sarah Chen"
          autoComplete="off"
          aria-describedby={errors.name && touched.name ? "name-error" : undefined}
          aria-invalid={!!(errors.name && touched.name)}
        />
        {touched.name && errors.name && (
          <p id="name-error" className={styles.errorMsg} role="alert">
            <span className={styles.errorIcon}>⚠</span> {errors.name}
          </p>
        )}
      </div>

      {/* Specialization */}
      <div className={styles.fieldGroup}>
        <label className={styles.label} htmlFor="doctor-spec">
          Specialization <span className={styles.required}>*</span>
        </label>
        <div className={styles.selectWrapper}>
          <select
            id="doctor-spec"
            name="specialization"
            className={fieldClass("specialization")}
            value={values.specialization}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-describedby={errors.specialization && touched.specialization ? "spec-error" : undefined}
            aria-invalid={!!(errors.specialization && touched.specialization)}
          >
            <option value="">Select specialization…</option>
            {SPECIALIZATIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <span className={styles.selectArrow}>▾</span>
        </div>
        {touched.specialization && errors.specialization && (
          <p id="spec-error" className={styles.errorMsg} role="alert">
            <span className={styles.errorIcon}>⚠</span> {errors.specialization}
          </p>
        )}
      </div>

      {/* Working Hours */}
      <div className={styles.hoursRow}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="start-hour">
            Start Hour <span className={styles.required}>*</span>
          </label>
          <div className={styles.hourInputWrapper}>
            <input
              id="start-hour"
              name="start_hour"
              type="number"
              min="0"
              max="23"
              className={fieldClass("start_hour")}
              value={values.start_hour}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="0–23"
              aria-describedby={errors.start_hour && touched.start_hour ? "start-error" : undefined}
              aria-invalid={!!(errors.start_hour && touched.start_hour)}
            />
            <span className={styles.hourSuffix}>:00</span>
          </div>
          {touched.start_hour && errors.start_hour && (
            <p id="start-error" className={styles.errorMsg} role="alert">
              <span className={styles.errorIcon}>⚠</span> {errors.start_hour}
            </p>
          )}
        </div>

        <div className={styles.hourDivider}>→</div>

        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="end-hour">
            End Hour <span className={styles.required}>*</span>
          </label>
          <div className={styles.hourInputWrapper}>
            <input
              id="end-hour"
              name="end_hour"
              type="number"
              min="1"
              max="23"
              className={fieldClass("end_hour")}
              value={values.end_hour}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="0–23"
              aria-describedby={errors.end_hour && touched.end_hour ? "end-error" : undefined}
              aria-invalid={!!(errors.end_hour && touched.end_hour)}
            />
            <span className={styles.hourSuffix}>:00</span>
          </div>
          {touched.end_hour && errors.end_hour && (
            <p id="end-error" className={styles.errorMsg} role="alert">
              <span className={styles.errorIcon}>⚠</span> {errors.end_hour}
            </p>
          )}
        </div>
      </div>

      {/* Preview working hours if both are valid */}
      {values.start_hour !== "" && values.end_hour !== "" &&
       !errors.start_hour && !errors.end_hour && (
        <div className={styles.hoursPreview}>
          <span className={styles.previewIcon}>🕐</span>
          Working hours: {parseInt(values.start_hour)}:00 – {parseInt(values.end_hour)}:00
          &nbsp;({parseInt(values.end_hour) - parseInt(values.start_hour)} hrs)
        </div>
      )}

      {/* Actions */}
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.cancelBtn}
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className={styles.submittingLabel}>
              <span className={styles.btnSpinner} />
              Saving…
            </span>
          ) : (
            "Add Doctor"
          )}
        </button>
      </div>
    </form>
  );
}

export default AddDoctorForm;
