function lastNDaysISO(count: number): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export default function StreakCalendar({ activityDays }: { activityDays: Set<string> }) {
  const days = lastNDaysISO(84);

  return (
    <div>
      <h2 className="text-sm font-semibold text-zinc-700">Last 12 Weeks</h2>
      <div className="mt-2 flex flex-wrap gap-1">
        {days.map((day) => (
          <div
            key={day}
            title={day}
            className={`h-3 w-3 rounded-sm ${activityDays.has(day) ? "bg-green-500" : "bg-zinc-200"}`}
          />
        ))}
      </div>
    </div>
  );
}
