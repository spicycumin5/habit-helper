import { subtractDayISO } from "./dates";
import type { Effort, MilestoneStatus } from "./types";

export const EFFORT_XP: Record<Effort, number> = {
  small: 10,
  medium: 25,
  large: 50,
};

function halfXp(effort: Effort): number {
  return Math.round(EFFORT_XP[effort] * 0.5);
}

export interface CompletionResult {
  amount: number;
  reason: "completed_on_time" | "completed_late";
}

/** completedDateISO and dueDateISO are both date-only (YYYY-MM-DD). */
export function computeCompletionXp(effort: Effort, dueDateISO: string, completedDateISO: string): CompletionResult {
  if (completedDateISO <= dueDateISO) {
    return { amount: EFFORT_XP[effort], reason: "completed_on_time" };
  }
  return { amount: halfXp(effort), reason: "completed_late" };
}

/** Returns the (negative) XP delta to apply once, the moment a pending milestone flips to missed. */
export function computeMissPenalty(effort: Effort): number {
  return -halfXp(effort);
}

export function isOverdue(status: MilestoneStatus, dueDateISO: string, todayISO: string): boolean {
  return status === "pending" && dueDateISO < todayISO;
}

/**
 * Consecutive-day streak walking back from today. A day breaks the streak only if
 * something was due that day and nothing was completed on it. Days with nothing due
 * are free gaps — they neither extend nor break the streak. Today itself is never
 * treated as a break, since the day isn't over yet.
 */
export function computeStreak(
  activityDates: ReadonlySet<string>,
  dueDates: ReadonlySet<string>,
  todayISO: string,
  earliestDateISO: string
): number {
  let streak = 0;
  let cursor = todayISO;

  while (cursor >= earliestDateISO) {
    if (activityDates.has(cursor)) {
      streak++;
    } else if (cursor !== todayISO && dueDates.has(cursor)) {
      break;
    }
    cursor = subtractDayISO(cursor);
  }

  return streak;
}

export interface LevelInfo {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
}

const XP_PER_LEVEL_UNIT = 50;

export function levelFromXp(totalXp: number): LevelInfo {
  const xp = Math.max(0, totalXp);
  const level = Math.floor(Math.sqrt(xp / XP_PER_LEVEL_UNIT)) + 1;
  const xpAtCurrentLevel = XP_PER_LEVEL_UNIT * (level - 1) ** 2;
  const xpAtNextLevel = XP_PER_LEVEL_UNIT * level ** 2;
  return {
    level,
    xpIntoLevel: xp - xpAtCurrentLevel,
    xpForNextLevel: xpAtNextLevel - xpAtCurrentLevel,
  };
}
