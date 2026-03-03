/**
 * src/components/Doctors/DoctorCard.jsx
 * ───────────────────────────────────────
 * Displays a single doctor's info in a card.
 * Animates in with a staggered delay based on index for the grid reveal.
 */

import { formatWorkingHours } from "../../utils/formatters";
import styles from "./DoctorCard.module.css";

// Deterministic color assignment by specialization string hash
const TAG_CLASSES = [
  styles.tag1, styles.tag2, styles.tag3,
  styles.tag4, styles.tag5, styles.tag6,
];

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function getTagClass(specialization) {
  return TAG_CLASSES[hashString(specialization) % TAG_CLASSES.length];
}

// Specialization → icon mapping
const SPEC_ICONS = {
  cardiology: "❤️",
  neurology: "🧠",
  orthopedics: "🦴",
  pediatrics: "👶",
  dermatology: "🌿",
  oncology: "🔬",
  psychiatry: "💬",
  radiology: "📡",
  "general practice": "🩺",
  gynecology: "🌸",
  ophthalmology: "👁️",
};

function getSpecIcon(specialization) {
  return SPEC_ICONS[specialization.toLowerCase()] ?? "⚕️";
}

/**
 * @param {{
 *   doctor: { id: number; name: string; specialization: string; start_hour: number; end_hour: number },
 *   index: number,
 * }} props
 */
function DoctorCard({ doctor, index }) {
  const tagClass = getTagClass(doctor.specialization);
  const icon = getSpecIcon(doctor.specialization);
  const initials = doctor.name
    .replace(/^Dr\.?\s*/i, "")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article
      className={styles.card}
      style={{ animationDelay: `${index * 60}ms` }}
      aria-label={`Dr. ${doctor.name}, ${doctor.specialization}`}
    >
      {/* Accent bar — color from specialization hash */}
      <div className={`${styles.accentBar} ${tagClass}`} />

      <div className={styles.cardBody}>
        {/* Avatar */}
        <div className={`${styles.avatar} ${tagClass}`}>
          {initials}
        </div>

        {/* Info */}
        <div className={styles.info}>
          <h3 className={styles.name}>{doctor.name}</h3>

          <span className={`${styles.specBadge} ${tagClass}`}>
            <span className={styles.specIcon}>{icon}</span>
            {doctor.specialization}
          </span>
        </div>

        {/* Working hours */}
        <div className={styles.hoursBlock}>
          <div className={styles.hoursIcon}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
          <div className={styles.hoursText}>
            <span className={styles.hoursLabel}>Working hours</span>
            <span className={styles.hoursValue}>
              {formatWorkingHours(doctor.start_hour, doctor.end_hour)}
            </span>
          </div>
        </div>

        {/* Duration pill */}
        <div className={styles.durationPill}>
          {doctor.end_hour - doctor.start_hour}h shift
        </div>
      </div>
    </article>
  );
}

export default DoctorCard;
