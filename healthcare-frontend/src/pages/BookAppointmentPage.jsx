/**
 * src/pages/BookAppointmentPage.jsx
 * ────────────────────────────────────
 * Page wrapper for the booking form.
 * Handles the "no doctors yet" empty state so the form never renders
 * into a broken empty-dropdown state.
 */

import { Link } from "react-router-dom";
import { useDoctors } from "../context/DoctorContext";
import { usePageTitle } from "../hooks";
import BookAppointmentForm from "../components/Appointments/BookAppointmentForm";
import Spinner from "../components/UI/Spinner";
import styles from "./BookAppointmentPage.module.css";

function BookAppointmentPage() {
  usePageTitle("Book Appointment");
  const { doctors, isLoading: doctorsLoading, error: doctorsError } = useDoctors();

  return (
    <div className={styles.page}>
      {/* Page header */}
      <header className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Book Appointment</h1>
          <p className={styles.pageSubtitle}>
            Schedule a patient appointment with one of our specialists.
          </p>
        </div>
        <Link to="/appointments" className={styles.backLink}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          View All Appointments
        </Link>
      </header>

      {/* Content */}
      <div className={styles.layout}>
        <div className={styles.formCard}>
          {doctorsLoading ? (
            <div className={styles.centeredState}>
              <Spinner size="lg" label="Loading doctors…" showLabel />
            </div>
          ) : doctorsError ? (
            <div className={styles.centeredState}>
              <p className={styles.errorText}>Failed to load doctors. Please refresh the page.</p>
            </div>
          ) : doctors.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon} aria-hidden="true">🩺</div>
              <h2 className={styles.emptyTitle}>No doctors available</h2>
              <p className={styles.emptyText}>
                You need to add at least one doctor before booking appointments.
              </p>
              <Link to="/doctors" className={styles.addDoctorBtn}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Add a Doctor First
              </Link>
            </div>
          ) : (
            <BookAppointmentForm />
          )}
        </div>

        {/* Sidebar hint panel */}
        <aside className={styles.sidebar}>
          <div className={styles.hintCard}>
            <h3 className={styles.hintTitle}>How it works</h3>
            <ol className={styles.hintList}>
              <li>
                <span className={styles.hintStep}>1</span>
                <div>
                  <strong>Choose a doctor</strong>
                  <p>Select from the available specialists.</p>
                </div>
              </li>
              <li>
                <span className={styles.hintStep}>2</span>
                <div>
                  <strong>Enter patient details</strong>
                  <p>Provide the patient's full name.</p>
                </div>
              </li>
              <li>
                <span className={styles.hintStep}>3</span>
                <div>
                  <strong>Pick a date & time</strong>
                  <p>Choose an available slot — booked slots are shown.</p>
                </div>
              </li>
              <li>
                <span className={styles.hintStep}>4</span>
                <div>
                  <strong>Confirm</strong>
                  <p>Review the summary and confirm your booking.</p>
                </div>
              </li>
            </ol>
          </div>

          <div className={styles.hintCard}>
            <h3 className={styles.hintTitle}>Good to know</h3>
            <ul className={styles.noteList}>
              <li>Slots are one hour each.</li>
              <li>Past times are automatically disabled.</li>
              <li>Grayed slots are already booked.</li>
              <li>You can cancel bookings from the Appointments page.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default BookAppointmentPage;
