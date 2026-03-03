/**
 * src/App.jsx
 * ────────────
 * Root component. Composes the provider tree in the correct dependency order:
 *
 *   AppProvider (toasts, global loading)
 *     └── DoctorProvider (doctor list — depends on AppProvider for notify)
 *           └── AppointmentProvider (booking actions — depends on AppProvider)
 *                 └── AppRouter (routing + pages)
 *
 * Nothing else lives here — keep it as a pure composition root.
 */

import { AppProvider } from "./context/AppContext";
import { DoctorProvider } from "./context/DoctorContext";
import { AppointmentProvider } from "./context/AppointmentContext";
import { AppRouter } from "./router";

function App() {
  return (
    <AppProvider>
      <DoctorProvider>
        <AppointmentProvider>
          <AppRouter />
        </AppointmentProvider>
      </DoctorProvider>
    </AppProvider>
  );
}

export default App;
