import type { LevelInfo } from "@/lib/gamification";

export default function LevelBadge({ level, totalXp }: { level: LevelInfo; totalXp: number }) {
  const pct = level.xpForNextLevel === 0 ? 100 : Math.round((level.xpIntoLevel / level.xpForNextLevel) * 100);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-xs font-medium uppercase tracking-wide text-zinc-500">Level</div>
          <div className="text-3xl font-bold text-zinc-900">{level.level}</div>
        </div>
        <div className="text-right text-xs text-zinc-500">{Math.max(0, totalXp)} XP total</div>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 text-xs text-zinc-500">
        {level.xpIntoLevel} / {level.xpForNextLevel} XP to level {level.level + 1}
      </div>
    </div>
  );
}
