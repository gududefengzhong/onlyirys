import { StatsOverview } from "../../../components/stats-overview";
import { QuickActions } from "../../../components/quick-actions";
import { RecentActivity } from "../../../components/recent-activity";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      {/* Page Title */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
          <span className="text-5xl">📊</span>
          Dashboard
        </h1>
        <p className="text-white/70 text-lg">
          View your data overview and quick actions
        </p>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        {/* Left: Data Overview and Recent Activity */}
        <div className="space-y-6">
          <StatsOverview />
          <RecentActivity />
        </div>

        {/* Right: Quick Actions */}
        <div className="space-y-6">
          <QuickActions />
        </div>
      </div>
    </div>
  );
}
