import Sidebar from "./_components/sidebar";
import { InstallBanner } from "./pwa/InstallBanner";
import { Announcements } from "./_components/Announcements";
import { TermsPrompt } from "./_components/TermsPrompt";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-paper">
      <Sidebar />
      <InstallBanner />

      {/* lg:pl-64 makes room for the desktop rail; pb-32 keeps content clear of the floating mobile bar */}
      <div className="pb-32 lg:pb-0 lg:pl-64">
        <Announcements />
        {children}
      </div>
      <TermsPrompt />
    </div>
  );
}
