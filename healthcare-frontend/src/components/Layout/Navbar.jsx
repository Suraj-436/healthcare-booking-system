/**
 * src/components/Layout/Navbar.jsx
 */

import { NavLink } from "react-router-dom";
import { APP_NAME } from "../../utils/env";
import styles from "./Navbar.module.css";

const NAV_LINKS = [
  { to: "/",             label: "Home",         end: true },
  { to: "/doctors",      label: "Doctors" },
  { to: "/appointments", label: "Appointments" },
];

function Navbar() {
  return (
    <header className={styles.navbar}>
      <NavLink to="/" className={styles.brand}>
        <span className={styles.brandIcon}>🏥</span>
        <span className={styles.brandName}>{APP_NAME}</span>
      </NavLink>

      <nav className={styles.nav} aria-label="Main navigation">
        <ul className={styles.navList}>
          {NAV_LINKS.map(({ to, label, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkActive : ""}`
                }
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

export default Navbar;
