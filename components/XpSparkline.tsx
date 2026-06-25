import type { XpHistoryPoint } from "@/lib/data";

export default function XpSparkline({ history }: { history: XpHistoryPoint[] }) {
  if (history.length < 2) return null;

  const width = 600;
  const height = 80;
  const xpValues = history.map((h) => h.cumulativeXp);
  const maxXp = Math.max(...xpValues, 1);
  const minXp = Math.min(...xpValues, 0);
  const range = maxXp - minXp || 1;

  const points = history
    .map((point, i) => {
      const x = (i / (history.length - 1)) * width;
      const y = height - ((point.cumulativeXp - minXp) / range) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div>
      <h2 className="text-sm font-semibold text-zinc-700">XP Over Time</h2>
      <svg viewBox={`0 0 ${width} ${height}`} className="mt-2 h-20 w-full" preserveAspectRatio="none">
        <polyline points={points} fill="none" stroke="rgb(99 102 241)" strokeWidth="2" />
      </svg>
    </div>
  );
}
