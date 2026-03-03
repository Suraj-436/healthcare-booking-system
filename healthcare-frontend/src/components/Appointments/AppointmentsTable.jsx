/**
 * src/components/Appointments/AppointmentsTable.jsx
 * ───────────────────────────────────────────────────
 * Sortable, filterable appointments table.
 *
 * Sort columns: doctor name · patient name · slot time (default: slot asc)
 * Filter: delegated from AppointmentsPage via filterQuery prop
 * Cancel: ConfirmModal with appointment detail — zero window.confirm() calls
 * Date format: "Mon, Feb 26 · 10:00 AM" (via formatSlot)
 * Global state update: cancelAppointment() in context removes row optimistically
 */

import { useCallback, useMemo, useState } from "react";
import { formatSlot, slotToSortKey } from "../../utils/formatters";
import { useDoctors } from "../../context/DoctorContext";
import { useAppointments } from "../../context/AppointmentContext";
import ConfirmModal from "../UI/ConfirmModal";
import styles from "./AppointmentsTable.module.css";

// ── Column definitions ────────────────────────────────────────────────────────

const COLUMNS = [
  { key: "id",           label: "#",          sortable: false, width: "60px"  },
  { key: "doctor",       label: "Doctor",      sortable: true               },
  { key: "patient_name", label: "Patient",     sortable: true               },
  { key: "slot",         label: "Appointment", sortable: true               },
  { key: "status",       label: "Status",      sortable: false, width: "90px"  },
  { key: "actions",      label: "",            sortable: false, width: "90px"  },
];

// ── Sort logic ────────────────────────────────────────────────────────────────

function sortRows(list, column, direction, doctorMap) {
  const m = direction === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    switch (column) {
      case "doctor": {
        const na = doctorMap[a.doctor_id]?.name ?? "";
        const nb = doctorMap[b.doctor_id]?.name ?? "";
        return m * na.localeCompare(nb);
      }
      case "patient_name":
        return m * a.patient_name.localeCompare(b.patient_name);
      case "slot":
        return m * slotToSortKey(a.slot).localeCompare(slotToSortKey(b.slot));
      default:
        return 0;
    }
  });
}

// ── Sort header ───────────────────────────────────────────────────────────────

function SortIcon({ isActive, dir }) {
  if (!isActive) {
    return (
      <svg className={styles.sortIconNeutral} viewBox="0 0 16 16" fill="currentColor" width="12" height="12" aria-hidden="true">
        <path d="M4 5h8M4 8h6M4 11h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
      </svg>
    );
  }
  return (
    <svg className={styles.sortIconActive} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="12" height="12" aria-hidden="true">
      {dir === "asc"
        ? <><path d="M8 12V4"/><path d="M5 7l3-3 3 3"/></>
        : <><path d="M8 4v8"/><path d="M5 9l3 3 3-3"/></>
      }
    </svg>
  );
}

// ── Status badge (upcoming / past) ────────────────────────────────────────────

function StatusBadge({ slot }) {
  const isUpcoming = new Date(slot) >= new Date();
  return (
    <span className={`${styles.statusBadge} ${isUpcoming ? styles.statusUpcoming : styles.statusPast}`}>
      {isUpcoming ? "Upcoming" : "Past"}
    </span>
  );
}

// ── Appointment row ───────────────────────────────────────────────────────────

function AppointmentRow({ appt, doctor, index, onCancel }) {
  // Split formatted slot into date line + time line
  const formatted = formatSlot(appt.slot);
  const midpoint  = formatted.indexOf(" · ");
  const datePart  = midpoint !== -1 ? formatted.slice(0, midpoint) : formatted;
  const timePart  = midpoint !== -1 ? formatted.slice(midpoint + 3) : "";

  return (
    <tr
      className={styles.row}
      style={{ animationDelay: `${Math.min(index * 35, 350)}ms` }}
    >
      {/* ID */}
      <td className={styles.cellId}>
        <span className={styles.idBadge}>#{appt.id}</span>
      </td>

      {/* Doctor */}
      <td className={styles.cell}>
        {doctor ? (
          <div className={styles.stackedCell}>
            <span className={styles.primary}>{doctor.name}</span>
            <span className={styles.secondary}>{doctor.specialization}</span>
          </div>
        ) : (
          <span className={styles.muted}>Doctor #{appt.doctor_id}</span>
        )}
      </td>

      {/* Patient */}
      <td className={styles.cell}>
        <div className={styles.stackedCell}>
          <span className={styles.primary}>{appt.patient_name}</span>
        </div>
      </td>

      {/* Slot */}
      <td className={styles.cell}>
        <div className={styles.stackedCell}>
          <span className={styles.slotDate}>{datePart}</span>
          <span className={styles.slotTime}>{timePart}</span>
        </div>
      </td>

      {/* Status */}
      <td className={styles.cellStatus}>
        <StatusBadge slot={appt.slot} />
      </td>

      {/* Cancel action */}
      <td className={styles.cellActions}>
        <button
          className={styles.cancelBtn}
          onClick={() => onCancel(appt)}
          aria-label={`Cancel appointment #${appt.id} for ${appt.patient_name}`}
        >
          Cancel
        </button>
      </td>
    </tr>
  );
}

// ── Main table component ──────────────────────────────────────────────────────

/**
 * @param {{ filterQuery: string }} props
 */
function AppointmentsTable({ filterQuery }) {
  const { appointments, isSubmitting, cancelAppointment } = useAppointments();
  const { doctors } = useDoctors();

  const [sortCol, setSortCol] = useState("slot");
  const [sortDir, setSortDir] = useState("asc");
  const [target, setTarget]   = useState(null); // appointment awaiting confirmation

  // O(1) doctor lookup
  const doctorMap = useMemo(
    () => Object.fromEntries(doctors.map((d) => [d.id, d])),
    [doctors]
  );

  // Filter → sort
  const rows = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    const filtered = q
      ? appointments.filter(
          (a) =>
            a.patient_name.toLowerCase().includes(q) ||
            (doctorMap[a.doctor_id]?.name ?? "").toLowerCase().includes(q) ||
            (doctorMap[a.doctor_id]?.specialization ?? "").toLowerCase().includes(q)
        )
      : appointments;
    return sortRows(filtered, sortCol, sortDir, doctorMap);
  }, [appointments, filterQuery, sortCol, sortDir, doctorMap]);

  // Column sort toggle
  const handleSort = useCallback((col) => {
    setSortDir((d) => (sortCol === col ? (d === "asc" ? "desc" : "asc") : "asc"));
    setSortCol(col);
  }, [sortCol]);

  // Cancel flow
  const handleCancelClick  = useCallback((appt) => setTarget(appt), []);
  const handleConfirmClose = useCallback(() => setTarget(null), []);
  const handleConfirm      = useCallback(async () => {
    if (!target) return;
    const ok = await cancelAppointment(target.id);
    if (ok) setTarget(null);
  }, [cancelAppointment, target]);

  return (
    <>
      <div className={styles.wrapper} role="region" aria-label="Appointments list">
        <table className={styles.table}>
          {/* Column widths */}
          <colgroup>
            {COLUMNS.map((col) => (
              <col key={col.key} style={col.width ? { width: col.width } : undefined} />
            ))}
          </colgroup>

          <thead>
            <tr className={styles.headRow}>
              {COLUMNS.map((col) => {
                const isActive = sortCol === col.key;
                return (
                  <th
                    key={col.key}
                    className={`${styles.th} ${col.sortable ? styles.thSortable : ""} ${isActive ? styles.thActive : ""}`}
                    onClick={col.sortable ? () => handleSort(col.key) : undefined}
                    aria-sort={
                      col.sortable && isActive
                        ? sortDir === "asc" ? "ascending" : "descending"
                        : undefined
                    }
                  >
                    <span className={styles.thInner}>
                      {col.label}
                      {col.sortable && <SortIcon isActive={isActive} dir={sortDir} />}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className={styles.emptyCell}>
                  {filterQuery
                    ? `No appointments match "${filterQuery}"`
                    : "No appointments found."}
                </td>
              </tr>
            ) : (
              rows.map((appt, i) => (
                <AppointmentRow
                  key={appt.id}
                  appt={appt}
                  doctor={doctorMap[appt.doctor_id]}
                  index={i}
                  onCancel={handleCancelClick}
                />
              ))
            )}
          </tbody>
        </table>

        {/* Row count footer */}
        {rows.length > 0 && (
          <div className={styles.tableFooter}>
            {filterQuery
              ? `Showing ${rows.length} of ${appointments.length} appointments`
              : `${rows.length} appointment${rows.length !== 1 ? "s" : ""}`}
          </div>
        )}
      </div>

      {/* ── Cancel confirmation modal ─────────────────────────────────────── */}
      <ConfirmModal
        isOpen={!!target}
        onClose={handleConfirmClose}
        onConfirm={handleConfirm}
        title="Cancel Appointment?"
        description="This will permanently remove the appointment. The time slot will become available again."
        confirmLabel="Yes, Cancel It"
        cancelLabel="Keep It"
        variant="danger"
        isLoading={isSubmitting}
        detail={
          target ? (
            <AppointmentDetail
              appt={target}
              doctorName={doctorMap[target.doctor_id]?.name ?? `Doctor #${target.doctor_id}`}
            />
          ) : null
        }
      />
    </>
  );
}

// ── Appointment detail for confirm modal ──────────────────────────────────────

function AppointmentDetail({ appt, doctorName }) {
  return (
    <dl className={styles.detailList}>
      <DetailRow label="Patient" value={appt.patient_name} />
      <DetailRow label="Doctor"  value={doctorName} />
      <DetailRow label="Slot"    value={formatSlot(appt.slot)} />
    </dl>
  );
}

function DetailRow({ label, value }) {
  return (
    <>
      <dt className={styles.detailLabel}>{label}</dt>
      <dd className={styles.detailValue}>{value}</dd>
    </>
  );
}

export default AppointmentsTable;
