import { getDashboardData } from "@/lib/data";
import { getDashboardHabits, getActiveGoals } from "@/lib/habitsData";
import LevelBadge from "@/components/LevelBadge";
import Banner from "@/components/Banner";
import StreakCalendar from "@/components/StreakCalendar";
import XpSparkline from "@/components/XpSparkline";
import QuoteBanner from "@/components/QuoteBanner";
import GoalsCard from "@/components/GoalsCard";
import HabitSection from "@/components/HabitSection";

export default function DashboardPage() {
  const data = getDashboardData();
  const habits = getDashboardHabits();
  const goals = getActiveGoals();

  return (
    <div className="flex flex-col gap-6">
      <Banner overdue={data.overdueMilestones} dueToday={data.todaysMilestones} />

      <QuoteBanner />

      <GoalsCard goals={goals} />

      <div className="grid gap-4 sm:grid-cols-3">
        <HabitSection title="Today" cadence="daily" habits={habits.daily} />
        <HabitSection title="This Week" cadence="weekly" habits={habits.weekly} />
        <HabitSection title="This Month" cadence="monthly" habits={habits.monthly} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <LevelBadge level={data.level} totalXp={data.totalXp} />
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">Current Streak</div>
          <div className="mt-1 text-3xl font-bold text-zinc-900">
            {data.streak} day{data.streak === 1 ? "" : "s"}
          </div>
          <p className="mt-1 text-xs text-zinc-500">Breaks only when a deadline passes with nothing completed.</p>
        </div>
      </div>

      <StreakCalendar activityDays={data.activityDays} />

      <XpSparkline history={data.xpHistory} />

      <div>
        <h2 className="text-sm font-semibold text-zinc-700">Recent Activity</h2>
        {data.recentActivity.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">Nothing yet. Complete a milestone to get started.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-1">
            {data.recentActivity.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between rounded border border-zinc-100 bg-white px-3 py-2 text-sm"
              >
                <span className="text-zinc-700">
                  {entry.milestoneTitle ?? "Unknown milestone"}
                  {entry.projectName ? ` (${entry.projectName})` : ""}
                </span>
                <span className={entry.amount >= 0 ? "font-medium text-green-600" : "font-medium text-red-600"}>
                  {entry.amount >= 0 ? "+" : ""}
                  {entry.amount} XP
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
