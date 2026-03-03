/**
 * src/router.jsx
 * React Router v6 route configuration.
 *
 * Route map:
 *   /                    → HomePage
 *   /doctors             → DoctorsPage
 *   /appointments        → AppointmentsPage
 *   /appointments/new    → BookAppointmentPage
 *   *                    → NotFoundPage
 */

import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import AppLayout from "./components/Layout/AppLayout";
import Spinner from "./components/UI/Spinner";

const HomePage             = lazy(() => import("./pages/HomePage"));
const DoctorsPage          = lazy(() => import("./pages/DoctorsPage"));
const AppointmentsPage     = lazy(() => import("./pages/AppointmentsPage"));
const BookAppointmentPage  = lazy(() => import("./pages/BookAppointmentPage"));
const NotFoundPage         = lazy(() => import("./pages/NotFoundPage"));

function PageFallback() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
      <Spinner size="lg" label="Loading page…" />
    </div>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <Suspense fallback={<PageFallback />}><HomePage /></Suspense>,
      },
      {
        path: "doctors",
        element: <Suspense fallback={<PageFallback />}><DoctorsPage /></Suspense>,
      },
      {
        path: "appointments",
        element: <Suspense fallback={<PageFallback />}><AppointmentsPage /></Suspense>,
      },
      {
        path: "appointments/new",
        element: <Suspense fallback={<PageFallback />}><BookAppointmentPage /></Suspense>,
      },
      {
        path: "*",
        element: <Suspense fallback={<PageFallback />}><NotFoundPage /></Suspense>,
      },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}

export default router;
