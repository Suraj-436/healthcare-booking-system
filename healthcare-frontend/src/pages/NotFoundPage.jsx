/**
 * src/pages/NotFoundPage.jsx
 * ───────────────────────────
 * 404 catch-all route.
 */

import { Link } from "react-router-dom";
import { usePageTitle } from "../hooks";
import styles from "./PageStub.module.css";

function NotFoundPage() {
  usePageTitle("404 Not Found");

  return (
    <div className={styles.stub}>
      <h1 className={styles.title}>404</h1>
      <p className={styles.description}>
        The page you're looking for doesn't exist.
      </p>
      <Link to="/" className={styles.homeLink}>
        ← Back to Home
      </Link>
    </div>
  );
}

export default NotFoundPage;
