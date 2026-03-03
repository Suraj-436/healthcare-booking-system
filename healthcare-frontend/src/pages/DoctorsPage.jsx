/**
 * src/pages/DoctorsPage.jsx
 * ──────────────────────────
 * Doctors listing page with card grid, live search, and Add Doctor modal.
 */

import { useMemo, useState, useCallback } from "react";
import { useDoctors } from "../context/DoctorContext";
import { usePageTitle } from "../hooks";
import DoctorCard from "../components/Doctors/DoctorCard";
import AddDoctorForm from "../components/Doctors/AddDoctorForm";
import Modal from "../components/UI/Modal";
import Spinner from "../components/UI/Spinner";
import ErrorMessage from "../components/UI/ErrorMessage";
import styles from "./DoctorsPage.module.css";

function DoctorsPage() {
  usePageTitle("Doctors");

  const { doctors, isLoading, error, refreshDoctors } = useDoctors();
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setModalOpen] = useState(false);

  // Client-side search filter
  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q)
    );
  }, [doctors, searchQuery]);

  const openModal = useCallback(() => setModalOpen(true), []);
  const closeModal = useCallback(() => setModalOpen(false), []);
  const handleAddSuccess = useCallback(() => closeModal(), [closeModal]);

  const uniqueSpecs = useMemo(
    () => [...new Set(doctors.map((d) => d.specialization))].sort(),
    [doctors]
  );

  return (
    <div className={styles.page}>

      {/* Header */}
      <header className={styles.pageHeader}>
        <div className={styles.headerText}>
          <h1 className={styles.pageTitle}>Our Doctors</h1>
          <p className={styles.pageSubtitle}>
            {isLoading
              ? "Loading…"
              : `${doctors.length} specialist${doctors.length !== 1 ? "s" : ""} across ${uniqueSpecs.length} field${uniqueSpecs.length !== 1 ? "s" : ""}`
            }
          </p>
        </div>
        <button className={styles.addBtn} onClick={openModal} aria-label="Add new doctor">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Doctor
        </button>
      </header>

      {/* Search */}
      <div className={styles.searchBar}>
        <div className={styles.searchInputWrapper}>
          <svg className={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            className={styles.searchInput}
            placeholder="Search by name or specialization…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search doctors"
          />
          {searchQuery && (
            <button className={styles.searchClear} onClick={() => setSearchQuery("")} aria-label="Clear search">
              ×
            </button>
          )}
        </div>
        {searchQuery && (
          <p className={styles.searchMeta} aria-live="polite">
            {filteredDoctors.length === 0
              ? "No results found"
              : `${filteredDoctors.length} result${filteredDoctors.length !== 1 ? "s" : ""} for "${searchQuery}"`
            }
          </p>
        )}
      </div>

      {/* Content states */}
      {isLoading ? (
        <div className={styles.centeredState}>
          <Spinner size="lg" label="Loading doctors…" />
          <p className={styles.stateText}>Fetching your team…</p>
        </div>

      ) : error ? (
        <div className={styles.centeredState}>
          <ErrorMessage message={error} onRetry={refreshDoctors} />
        </div>

      ) : doctors.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIllustration}>🩺</div>
          <h2 className={styles.emptyTitle}>No doctors yet</h2>
          <p className={styles.emptyText}>Add your first doctor to start booking appointments.</p>
          <button className={styles.addBtn} onClick={openModal}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add First Doctor
          </button>
        </div>

      ) : filteredDoctors.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIllustration}>🔍</div>
          <h2 className={styles.emptyTitle}>No matches found</h2>
          <p className={styles.emptyText}>
            Try a different name or specialization, or{" "}
            <button className={styles.clearLink} onClick={() => setSearchQuery("")}>clear the search</button>.
          </p>
        </div>

      ) : (
        <div className={styles.grid} role="list" aria-label="Doctor cards">
          {filteredDoctors.map((doctor, index) => (
            <div key={doctor.id} role="listitem">
              <DoctorCard doctor={doctor} index={index} />
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title="Add New Doctor" size="md">
        <AddDoctorForm onSuccess={handleAddSuccess} onCancel={closeModal} />
      </Modal>
    </div>
  );
}

export default DoctorsPage;
