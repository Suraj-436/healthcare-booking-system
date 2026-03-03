/**
 * src/pages/HomePage.jsx
 * ─────────────────────
 * Landing page stub — full implementation in next phase.
 */

import { usePageTitle } from "../hooks";
import Spinner from "../components/UI/Spinner";
import styles from "./PageStub.module.css";

function HomePage() {
  usePageTitle("Home");

  return (
    <div className={styles.stub}>
      <h1 className={styles.title}>Welcome to HealthBook</h1>
      <p className={styles.description}>
        Book and manage appointments with your doctors — fast and simple.
      </p>
      <p className={styles.badge}>Page under construction</p>
    </div>
  );
}

export default HomePage;
