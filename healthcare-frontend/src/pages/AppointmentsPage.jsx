/**
 * src/pages/AppointmentsPage.jsx
 * ─────────────────────────────────
 * Appointments management page with background polling.
 *
 * Polling behaviour:
 *   • silentRefresh() fires every 20 s while this page is mounted
 *   • Polling is PAUSED when isSubmitting is true (cancel / book mutation
 *     in flight) to avoid a race where a poll response overwrites optimistic
 *     state before the mutation resolves
 *   • silentRefresh does NOT set isLoading — the table stays visible and
 *     interactive throughout; only isSyncing flips to true
 *   • A subtle pulsing dot + "Updated X s ago" label gives the user
 *     confidence that data is fresh without being intrusive
 *   • Manual Refresh button still available and triggers a full reload
 *   • Interval is cleaned up automatically by usePolling on unmount
 */

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAppointments } from "../context/AppointmentContext";
import { useDoctors } from "../context/DoctorContext";
import { usePageTitle } from "../hooks";
import { usePolling } from "../hooks/usePolling";
import AppointmentsTable from "../components/Appointments/AppointmentsTable";
import Spinner from "../components/UI/Spinner";
import ErrorMessage from "../components/UI/ErrorMessage";
import styles from "./AppointmentsPage.module.css";

const POLL_INTERVAL_MS = 20_000; // 20 seconds

// ── Shimmer skeleton ──────────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <div className={styles.skeleton} aria-label="Loading appointments" aria-busy="true">
      <div className={styles.skeletonHeader} />
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className={styles.skeletonRow}
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className={styles.skeletonCell} style={{ width: "5%",  flexShrink: 0 }} />
          <div className={styles.skeletonCell} style={{ width: "24%" }} />
          <div className={styles.skeletonCell} style={{ width: "22%" }} />
          <div className={styles.skeletonCell} style={{ width: "33%" }} />
          <div className={styles.skeletonCell} style={{ width: "10%", flexShrink: 0 }} />
        </div>
      ))}
    </div>
  );
}

// ── Stat chip ─────────────────────────────────────────────────────────────────

function StatChip({ icon, label, value, accent }) {
  return (
    <div className={`${styles.statChip} ${accent ? styles.statChipAccent : ""}`}>
      <span className={styles.statIcon} aria-hidden="true">{icon}</span>
      <div className={styles.statText}>
        <span className={styles.statValue}>{value}</span>
        <span className={styles.statLabel}>{label}</span>
      </div>
    </div>
  );
}

// ── "Last updated" label ──────────────────────────────────────────────────────

function SyncStatus({ isSyncing, lastSyncedAt }) {
  const label = useMemo(() => {
    if (isSyncing) return "Syncing…";
    if (!lastSyncedAt) return null;
    const secs = Math.round((Date.now() - lastSyncedAt.getTime()) / 1000);
    if (secs < 5)  return "Just updated";
    if (secs < 60) return `Updated ${secs}s ago`;
    return `Updated ${Math.floor(secs / 60)}m ago`;
  }, [isSyncing, lastSyncedAt]);

  if (!label) return null;

  return (
    <span className={styles.syncStatus} aria-live="polite" aria-label={label}>
      <span
        className={`${styles.syncDot} ${isSyncing ? styles.syncDotPulsing : styles.syncDotIdle}`}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

function AppointmentsPage() {
  usePageTitle("Appointments");

  const {
    appointments,
    isLoading,
    isSyncing,
    error,
    isSubmitting,
    lastSyncedAt,
    refreshAppointments,
    silentRefresh,
  } = useAppointments();

  const { doctors } = useDoctors();
  const [filterQuery, setFilterQuery] = useState("");

  // ── Polling — 20 s interval, paused during active mutations ────────────────
  usePolling(silentRefresh, POLL_INTERVAL_MS, {
    enabled: true,
    paused: isSubmitting,  // don't poll mid-cancel or mid-book
  });

  // ── Derived state ──────────────────────────────────────────────────────────
  const doctorMap = useMemo(
    () => Object.fromEntries(doctors.map((d) => [d.id, d])),
    [doctors]
  );

  const stats = useMemo(() => {
    const now = new Date();
    const upcoming = appointments.filter((a) => new Date(a.slot) >= now).length;
    return { total: appointments.length, upcoming, past: appointments.length - upcoming };
  }, [appointments]);

  const filteredCount = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return appointments.length;
    return appointments.filter(
      (a) =>
        a.patient_name.toLowerCase().includes(q) ||
        (doctorMap[a.doctor_id]?.name ?? "").toLowerCase().includes(q) ||
        (doctorMap[a.doctor_id]?.specialization ?? "").toLowerCase().includes(q)
    ).length;
  }, [appointments, filterQuery, doctorMap]);

  const showToolbar = !isLoading && !error && appointments.length > 0;

  return (
    <div className={styles.page}>

      {/* ── Header ────────────────────────────────────────────────────────── */}
      <header className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <h1 className={styles.pageTitle}>Appointments</h1>
          <p className={styles.pageSubtitle} aria-live="polite">
            {isLoading
              ? "Loading…"
              : `${stats.total} total · ${stats.upcoming} upcoming · ${stats.past} past`}
          </p>
        </div>

        <div className={styles.headerActions}>
          {/* Polling status indicator */}
          <SyncStatus isSyncing={isSyncing} lastSyncedAt={lastSyncedAt} />

          <button
            className={styles.refreshBtn}
            onClick={refreshAppointments}
            disabled={isLoading || isSyncing}
            aria-label="Refresh appointments list"
          >
            <RefreshIcon spinning={isLoading} />
            Refresh
          </button>

          <Link to="/appointments/new" className={styles.newBtn}>
            <PlusIcon />
            Book Appointment
          </Link>
        </div>
      </header>

      {/* ── Stats chips ───────────────────────────────────────────────────── */}
      {showToolbar && (
        <div className={styles.statsRow} role="region" aria-label="Appointment statistics">
          <StatChip icon="📋" label="Total"    value={stats.total}    />
          <StatChip icon="📅" label="Upcoming" value={stats.upcoming} accent />
          <StatChip icon="✅" label="Past"     value={stats.past}     />
        </div>
      )}

      {/* ── Search / filter ───────────────────────────────────────────────── */}
      {showToolbar && (
        <div className={styles.searchRow}>
          <div className={styles.searchInputWrapper}>
            <SearchIcon />
            <input
              type="search"
              className={styles.searchInput}
              placeholder="Filter by patient or doctor name…"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              aria-label="Filter appointments"
            />
            {filterQuery && (
              <button
                className={styles.searchClear}
                onClick={() => setFilterQuery("")}
                aria-label="Clear filter"
              >
                ×
              </button>
            )}
          </div>

          {filterQuery && (
            <p className={styles.filterMeta} aria-live="polite">
              {filteredCount === 0
                ? "No matches"
                : `${filteredCount} of ${appointments.length} shown`}
            </p>
          )}
        </div>
      )}

      {/* ── Main content ──────────────────────────────────────────────────── */}
      {isLoading ? (
        <TableSkeleton />

      ) : error ? (
        <div className={styles.centeredState}>
          <ErrorMessage message={error} onRetry={refreshAppointments} />
        </div>

      ) : appointments.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIllustration} aria-hidden="true">📅</div>
          <h2 className={styles.emptyTitle}>No appointments yet</h2>
          <p className={styles.emptyText}>
            Book appointments for patients with your registered doctors.
          </p>
          <Link to="/appointments/new" className={styles.newBtn}>
            <PlusIcon />
            Book First Appointment
          </Link>
        </div>

      ) : (
        <AppointmentsTable filterQuery={filterQuery} />
      )}
    </div>
  );
}

// ── Icon components ───────────────────────────────────────────────────────────

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function RefreshIcon({ spinning }) {
  return (
    <svg
      width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
      className={spinning ? styles.spinning : ""}
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg className={styles.searchIcon} width="15" height="15" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export default AppointmentsPage;
