import { m } from "motion/react";
import { useLocation } from "react-router-dom";
import Sidebar from "./_components/sidebar";
import { InstallBanner } from "./pwa/InstallBanner";
import { Announcements } from "./_components/Announcements";
import { TermsPrompt } from "./_components/TermsPrompt";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-paper">
      <Sidebar />
      <InstallBanner />

      {/* lg:pl-64 makes room for the desktop rail; pb-32 keeps content clear of the floating mobile bar */}
      <div className="pb-32 lg:pb-0 lg:pl-64">
        <Announcements />
        {/* Each screen fades in; its sections then rise one after another (PageBody, kv-cascade). */}
        <m.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, ease: "easeOut" }}>
          {children}
        </m.div>
      </div>
      <TermsPrompt />
    </div>
  );
}
