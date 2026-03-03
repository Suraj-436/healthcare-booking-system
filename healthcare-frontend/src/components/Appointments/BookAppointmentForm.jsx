/**
 * src/components/Appointments/BookAppointmentForm.jsx
 * ─────────────────────────────────────────────────────
 * Full booking form with:
 *   - Doctor dropdown (from global DoctorContext)
 *   - Patient name (required, ≥ 2 chars)
 *   - Date picker (min = today, past dates disabled via HTML attr)
 *   - Time slot grid (1-hour slots between doctor's start_hour and end_hour)
 *     • Already-booked slots visually disabled (derived from appointments context)
 *     • Past slots on today disabled
 *   - Inline validation on blur + on submit
 *   - Loading spinner in submit button
 *   - Success → toast + form reset
 *   - API error → inline error banner
 *
 * Uses:
 *   useDoctors()        — for doctor list
 *   useAppointments()   — for bookAppointment() + existing appointments
 *   formatHour()        — "9:00 AM"
 *   buildSlotISO()      — "2025-03-15T10:00:00"
 *   todayDateString()   — "2025-03-15"
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDoctors } from "../../context/DoctorContext";
import { useAppointments } from "../../context/AppointmentContext";
import { formatHour, buildSlotISO, todayDateString, formatWorkingHours } from "../../utils/formatters";
import Spinner from "../UI/Spinner";
import styles from "./BookAppointmentForm.module.css";

// ── Constants ─────────────────────────────────────────────────────────────────

const TODAY = todayDateString();

const INITIAL_VALUES = {
  doctor_id: "",
  patient_name: "",
  date: "",
  slot_hour: null, // integer hour or null
};

// ── Validation ────────────────────────────────────────────────────────────────

function validate(values) {
  const errors = {};

  if (!values.doctor_id) {
    errors.doctor_id = "Please select a doctor.";
  }

  if (!values.patient_name.trim()) {
    errors.patient_name = "Patient name is required.";
  } else if (values.patient_name.trim().length < 2) {
    errors.patient_name = "Patient name must be at least 2 characters.";
  }

  if (!values.date) {
    errors.date = "Please choose a date.";
  } else if (values.date < TODAY) {
    errors.date = "Date cannot be in the past.";
  }

  if (values.slot_hour === null || values.slot_hour === undefined) {
    errors.slot_hour = "Please select a time slot.";
  }

  return errors;
}

// ── Slot grid ─────────────────────────────────────────────────────────────────

/**
 * Renders the grid of hour buttons for a selected doctor + date.
 */
function SlotGrid({ doctor, date, selectedHour, bookedHours, onSelect }) {
  // Generate slots [start_hour, start_hour+1, ..., end_hour-1]
  const slots = useMemo(() => {
    if (!doctor) return [];
    const result = [];
    for (let h = doctor.start_hour; h < doctor.end_hour; h++) {
      result.push(h);
    }
    return result;
  }, [doctor]);

  // Determine which slots are in the past (only relevant if date is today)
  const currentHour = useMemo(() => {
    if (!date || date !== TODAY) return -1;
    return new Date().getHours();
  }, [date]);

  if (!doctor || !date) {
    return (
      <div className={styles.slotPlaceholder}>
        {!doctor ? "Select a doctor to see available times" : "Choose a date to see available slots"}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className={styles.slotPlaceholder}>
        This doctor has no available hours configured.
      </div>
    );
  }

  return (
    <div className={styles.slotGrid} role="group" aria-label="Available time slots">
      {slots.map((hour) => {
        const isBooked   = bookedHours.has(hour);
        const isPast     = date === TODAY && hour <= currentHour;
        const isDisabled = isBooked || isPast;
        const isSelected = selectedHour === hour;
        const label      = formatHour(hour);

        return (
          <button
            key={hour}
            type="button"
            className={`${styles.slotBtn}
              ${isSelected  ? styles.slotSelected  : ""}
              ${isDisabled  ? styles.slotDisabled   : ""}
              ${isBooked    ? styles.slotBooked     : ""}
              ${isPast && !isBooked ? styles.slotPast : ""}
            `}
            onClick={() => !isDisabled && onSelect(hour)}
            disabled={isDisabled}
            aria-pressed={isSelected}
            aria-label={`${label}${isBooked ? " — already booked" : isPast ? " — past" : ""}`}
          >
            <span className={styles.slotTime}>{label}</span>
            {isBooked && <span className={styles.slotTag}>Taken</span>}
            {isPast && !isBooked && <span className={styles.slotTag}>Past</span>}
          </button>
        );
      })}
    </div>
  );
}

// ── Field error ───────────────────────────────────────────────────────────────

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className={styles.fieldError} role="alert">
      <svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
      </svg>
      {message}
    </p>
  );
}

// ── Main form component ───────────────────────────────────────────────────────

function BookAppointmentForm() {
  const { doctors, isLoading: doctorsLoading } = useDoctors();
  const { appointments, isSubmitting, bookAppointment } = useAppointments();

  const [values,  setValues]  = useState(INITIAL_VALUES);
  const [errors,  setErrors]  = useState({});
  const [touched, setTouched] = useState({});
  const [apiError, setApiError] = useState(null);

  // ── Derived: selected doctor object ────────────────────────────────────────
  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === Number(values.doctor_id)) ?? null,
    [doctors, values.doctor_id]
  );

  // ── Derived: which hours are already booked for this doctor+date ───────────
  const bookedHours = useMemo(() => {
    if (!values.doctor_id || !values.date) return new Set();
    const set = new Set();
    appointments.forEach((appt) => {
      if (appt.doctor_id !== Number(values.doctor_id)) return;
      const apptDate = appt.slot.slice(0, 10); // "YYYY-MM-DD"
      if (apptDate !== values.date) return;
      const apptHour = new Date(appt.slot).getHours();
      set.add(apptHour);
    });
    return set;
  }, [appointments, values.doctor_id, values.date]);

  // ── Reset slot when doctor or date changes ──────────────────────────────────
  useEffect(() => {
    setValues((prev) => ({ ...prev, slot_hour: null }));
    // Clear slot error when selection changes
    setErrors((prev) => ({ ...prev, slot_hour: undefined }));
  }, [values.doctor_id, values.date]);

  // ── Field handlers ──────────────────────────────────────────────────────────

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setApiError(null);
    // Live clear error after touch
    if (touched[name]) {
      const updated = { ...values, [name]: value };
      const newErrors = validate(updated);
      setErrors((prev) => ({ ...prev, [name]: newErrors[name] }));
    }
  }, [touched, values]);

  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const fieldErrors = validate(values);
    setErrors((prev) => ({ ...prev, [name]: fieldErrors[name] }));
  }, [values]);

  const handleSlotSelect = useCallback((hour) => {
    setValues((prev) => ({ ...prev, slot_hour: hour }));
    setErrors((prev) => ({ ...prev, slot_hour: undefined }));
    setTouched((prev) => ({ ...prev, slot_hour: true }));
  }, []);

  // ── Submit ──────────────────────────────────────────────────────────────────

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setApiError(null);

    // Mark everything touched
    setTouched({ doctor_id: true, patient_name: true, date: true, slot_hour: true });

    const allErrors = validate(values);
    setErrors(allErrors);

    if (Object.keys(allErrors).length > 0) return;

    const slotISO = buildSlotISO(values.date, values.slot_hour);

    const result = await bookAppointment({
      doctor_id:    Number(values.doctor_id),
      patient_name: values.patient_name.trim(),
      slot:         slotISO,
    });

    if (result) {
      // Success — reset form
      setValues(INITIAL_VALUES);
      setErrors({});
      setTouched({});
    } else {
      // bookAppointment showed a toast, but also show inline error for 409 conflicts
      setApiError("Booking failed. This slot may have just been taken — please choose another time.");
    }
  }, [values, bookAppointment]);

  // ── Input class helper ──────────────────────────────────────────────────────

  const inputClass = (name) => {
    const hasError = touched[name] && errors[name];
    const isValid  = touched[name] && !errors[name] && values[name];
    return [styles.input, hasError ? styles.inputError : "", isValid ? styles.inputValid : ""].join(" ").trim();
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Book appointment form"
    >

      {/* ── API error banner ───────────────────────────────────────────── */}
      {apiError && (
        <div className={styles.apiBanner} role="alert" aria-live="assertive">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
          </svg>
          <p>{apiError}</p>
          <button
            type="button"
            className={styles.apiBannerClose}
            onClick={() => setApiError(null)}
            aria-label="Dismiss error"
          >×</button>
        </div>
      )}

      {/* ═══ 1. Doctor ════════════════════════════════════════════════════ */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.stepBadge}>1</span>
          <h2 className={styles.sectionTitle}>Choose Doctor</h2>
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="doctor-select">
            Doctor <span className={styles.required}>*</span>
          </label>
          <div className={styles.selectWrapper}>
            {doctorsLoading ? (
              <div className={styles.loadingSelect}>
                <Spinner size="sm" label="Loading doctors…" />
                <span>Loading doctors…</span>
              </div>
            ) : (
              <>
                <select
                  id="doctor-select"
                  name="doctor_id"
                  className={inputClass("doctor_id")}
                  value={values.doctor_id}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-describedby={touched.doctor_id && errors.doctor_id ? "doctor-error" : undefined}
                  aria-invalid={!!(touched.doctor_id && errors.doctor_id)}
                  aria-required="true"
                >
                  <option value="">Select a doctor…</option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} — {doc.specialization}
                    </option>
                  ))}
                </select>
                <span className={styles.selectArrow} aria-hidden="true">▾</span>
              </>
            )}
          </div>
          <FieldError id="doctor-error" message={touched.doctor_id ? errors.doctor_id : null} />

          {/* Doctor info card */}
          {selectedDoctor && (
            <div className={styles.doctorCard}>
              <div className={styles.doctorAvatar}>
                {selectedDoctor.name.replace(/^Dr\.?\s*/i, "").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
              </div>
              <div className={styles.doctorInfo}>
                <span className={styles.doctorCardName}>{selectedDoctor.name}</span>
                <span className={styles.doctorCardSpec}>{selectedDoctor.specialization}</span>
                <span className={styles.doctorCardHours}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                  </svg>
                  {formatWorkingHours(selectedDoctor.start_hour, selectedDoctor.end_hour)}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ═══ 2. Patient ═══════════════════════════════════════════════════ */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.stepBadge}>2</span>
          <h2 className={styles.sectionTitle}>Patient Details</h2>
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="patient-name">
            Patient Name <span className={styles.required}>*</span>
          </label>
          <input
            id="patient-name"
            name="patient_name"
            type="text"
            className={inputClass("patient_name")}
            value={values.patient_name}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Full name of the patient"
            autoComplete="name"
            aria-describedby={touched.patient_name && errors.patient_name ? "patient-error" : undefined}
            aria-invalid={!!(touched.patient_name && errors.patient_name)}
            aria-required="true"
          />
          <FieldError id="patient-error" message={touched.patient_name ? errors.patient_name : null} />
        </div>
      </section>

      {/* ═══ 3. Date & Time ═══════════════════════════════════════════════ */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.stepBadge}>3</span>
          <h2 className={styles.sectionTitle}>Date & Time</h2>
        </div>

        {/* Date picker */}
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="appt-date">
            Appointment Date <span className={styles.required}>*</span>
          </label>
          <input
            id="appt-date"
            name="date"
            type="date"
            className={inputClass("date")}
            value={values.date}
            min={TODAY}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-describedby={touched.date && errors.date ? "date-error" : undefined}
            aria-invalid={!!(touched.date && errors.date)}
            aria-required="true"
          />
          <FieldError id="date-error" message={touched.date ? errors.date : null} />
        </div>

        {/* Time slot grid */}
        <div className={styles.fieldGroup}>
          <div className={styles.slotLabelRow}>
            <label className={styles.label}>
              Time Slot <span className={styles.required}>*</span>
            </label>
            {values.doctor_id && values.date && (
              <span className={styles.slotLegend}>
                <span className={styles.legendDot + " " + styles.legendAvailable} />Available
                <span className={styles.legendDot + " " + styles.legendBooked} />Taken
              </span>
            )}
          </div>

          <SlotGrid
            doctor={selectedDoctor}
            date={values.date}
            selectedHour={values.slot_hour}
            bookedHours={bookedHours}
            onSelect={handleSlotSelect}
          />
          <FieldError id="slot-error" message={touched.slot_hour ? errors.slot_hour : null} />
        </div>
      </section>

      {/* ═══ Booking summary + submit ══════════════════════════════════════ */}
      {values.doctor_id && values.patient_name && values.date && values.slot_hour !== null && (
        <div className={styles.summaryCard}>
          <h3 className={styles.summaryTitle}>Booking Summary</h3>
          <dl className={styles.summaryGrid}>
            <dt>Doctor</dt>
            <dd>{selectedDoctor?.name}</dd>
            <dt>Patient</dt>
            <dd>{values.patient_name}</dd>
            <dt>Slot</dt>
            <dd>{values.date} at {formatHour(values.slot_hour)}</dd>
          </dl>
        </div>
      )}

      <div className={styles.formActions}>
        <button
          type="button"
          className={styles.resetBtn}
          onClick={() => { setValues(INITIAL_VALUES); setErrors({}); setTouched({}); setApiError(null); }}
          disabled={isSubmitting}
        >
          Reset
        </button>
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? (
            <span className={styles.submittingLabel}>
              <Spinner size="sm" label="Booking…" />
              Booking…
            </span>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <path d="M20 6L9 17l-5-5"/>
              </svg>
              Confirm Booking
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export default BookAppointmentForm;
