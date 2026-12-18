import { Navigate, Routes, Route } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import LoginPage from "./pages/login/page";
import RegisterPage from "./pages/Register/page";

import DashboardLayout from "./dashboard/layout";
import UsersPage from "./dashboard/home/page";
import HospitalsLabHistoryPage from "./dashboard/consents/page";
import PatientRecordsPage from "./dashboard/records/page";
import RecordDetailPage from "./dashboard/records/detail";
import SettingsPage from "./dashboard/settings/page";
import NotificationsPage from "./dashboard/settings/notifications/page";
import LinkedIdsPage from "./dashboard/settings/linked-ids/page";
import OfflineSharingPage from "./dashboard/settings/offline-sharing/page";
import SafeguardPage from "./dashboard/security/page";
import QrScanPage from "./dashboard/scan/page";
import ProfilePage from "./dashboard/profile/page";

type DashboardTabKey = "home" | "hospitals" | "settings" | "logout";

import { useState } from "react";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const { isAuthenticated, initializing } = useAuth();
  // Kept for now to avoid changing behavior unexpectedly in layout.
  const [activeTab] = useState<DashboardTabKey>("home");

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-[color:var(--kv-brand)]" aria-label="Loading" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              {/* fallback dashboard index */}
              {activeTab === "home" ? (
                <UsersPage />
              ) : activeTab === "hospitals" ? (
                <HospitalsLabHistoryPage />
              ) : activeTab === "settings" ? (
                <SettingsPage />
              ) : (
                <UsersPage />
              )}
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/org/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <UsersPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/home"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <UsersPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/consents"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <HospitalsLabHistoryPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/records"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <PatientRecordsPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/records/:recordId"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <RecordDetailPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/settings"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <SettingsPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/settings/notifications"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <NotificationsPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/settings/linked-ids"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <LinkedIdsPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/settings/offline-sharing"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <OfflineSharingPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/security"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <SafeguardPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/scan"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <QrScanPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/profile"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <ProfilePage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
