import TopBar from "../_components/topbar";
import DashboardHome from "../_components/dashboard-home";

export default function HomePage() {
  return (
    <div>
      <TopBar title="Home" />
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-2 lg:p-8">
        <DashboardHome />
      </div>
    </div>
  );
}
