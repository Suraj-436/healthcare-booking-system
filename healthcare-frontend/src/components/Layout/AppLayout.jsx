/**
 * src/components/Layout/AppLayout.jsx
 * ─────────────────────────────────────
 * Root layout component rendered by every route.
 * Wraps pages in the shared chrome: Navbar + main content area + ToastContainer.
 */

import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import ToastContainer from "../UI/ToastContainer";
import styles from "./AppLayout.module.css";

function AppLayout() {
  return (
    <div className={styles.shell}>
      <Navbar />
      <main className={styles.main}>
        <div className={styles.container}>
          <Outlet />
        </div>
      </main>
      {/* Global toast notifications rendered outside the page flow */}
      <ToastContainer />
    </div>
  );
}

export default AppLayout;
