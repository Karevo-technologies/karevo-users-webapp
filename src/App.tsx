import { Navigate, Routes, Route, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import WelcomePage from "./pages/welcome/page";
import LoginPage from "./pages/login/page";
import RegisterPage from "./pages/Register/page";
import ForgotPasswordPage from "./pages/forgot-password/page";
import ResetPasswordPage from "./pages/reset-password/page";

import DashboardLayout from "./dashboard/layout";
import UsersPage from "./dashboard/home/page";
import HospitalsLabHistoryPage from "./dashboard/consents/page";
import PatientRecordsPage from "./dashboard/records/page";
import RecordDetailPage from "./dashboard/records/detail";
import SettingsPage from "./dashboard/settings/page";
import NotificationsPage from "./dashboard/settings/notifications/page";
import OfflineSharingPage from "./dashboard/settings/offline-sharing/page";
import SupportPage from "./dashboard/settings/support/page";
import FeedPage from "./dashboard/feed/page";
import SafeguardPage from "./dashboard/security/page";
import QrScanPage from "./dashboard/scan/page";
import ProfilePage from "./dashboard/profile/page";

type DashboardTabKey = "home" | "hospitals" | "settings" | "logout";

import { useEffect, useState } from "react";
import { useNotificationTaps } from "./lib/push";
import { hideBootSplash } from "./lib/boot-splash";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

/**
 * Logged out and on an unknown address. Dashboard links (a bookmark, an
 * expired session) are returning users: straight to sign-in. Anything else
 * gets the welcome screen.
 */
function LoggedOutRedirect() {
  const { pathname } = useLocation();
  const returning = /^\/(dashboard|org)(\/|$)/.test(pathname);
  return <Navigate to={returning ? "/login" : "/"} replace />;
}

export default function App() {
  const { isAuthenticated, initializing } = useAuth();
  const { pathname } = useLocation();
  useNotificationTaps();
  // Kept for now to avoid changing behavior unexpectedly in layout.
  const [activeTab] = useState<DashboardTabKey>("home");

  // The purple launch screen (index.html) stays up until the session check is done.
  useEffect(() => {
    if (!initializing) hideBootSplash();
  }, [initializing]);

  if (initializing) return null;

  // The password reset pages work signed in or out: someone still signed in on
  // this device can have forgotten their password. Rendered here, outside both
  // route sets, so the reset page stays mounted when saving a new password signs
  // this device out.
  if (/^\/reset-password\/?$/.test(pathname)) return <ResetPasswordPage />;
  if (/^\/forgot-password\/?$/.test(pathname)) return <ForgotPasswordPage />;

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="*" element={<LoggedOutRedirect />} />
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

      {/* Linked IDs is hidden until NIN verification is back; old links land on Settings. */}
      <Route path="/dashboard/settings/linked-ids" element={<Navigate to="/dashboard/settings" replace />} />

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
        path="/dashboard/settings/support"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <SupportPage />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard/feed"
        element={
          <ProtectedRoute>
            <DashboardLayout>
              <FeedPage />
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
