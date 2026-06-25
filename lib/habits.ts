import { previousPeriodKey } from "./habitDates";
import type { Cadence } from "./types";

/**
 * Walks backward from currentPeriod counting consecutive completed periods. A habit's
 * cadence is its own due schedule, so unlike the milestone streak there's no "free gap"
 * day - every period either has a completion or breaks the streak, except the current
 * (possibly still-open) period, which is neutral rather than breaking.
 */
export function computeHabitStreak(
  completedPeriods: ReadonlySet<string>,
  currentPeriod: string,
  cadence: Cadence,
  earliestPeriod: string
): number {
  let streak = 0;
  let cursor = currentPeriod;
  let isCurrent = true;

  while (cursor >= earliestPeriod) {
    if (completedPeriods.has(cursor)) {
      streak++;
    } else if (!isCurrent) {
      break;
    }
    isCurrent = false;
    cursor = previousPeriodKey(cadence, cursor);
  }

  return streak;
}
