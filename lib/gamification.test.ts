import { describe, it, expect } from "vitest";
import {
  EFFORT_XP,
  computeCompletionXp,
  computeMissPenalty,
  isOverdue,
  computeStreak,
  levelFromXp,
} from "./gamification";

describe("EFFORT_XP", () => {
  it("maps each effort tag to its fixed XP value", () => {
    expect(EFFORT_XP).toEqual({ small: 10, medium: 25, large: 50 });
  });
});

describe("computeCompletionXp", () => {
  it("awards full XP when completed before the due date", () => {
    expect(computeCompletionXp("medium", "2026-06-10", "2026-06-09")).toEqual({
      amount: 25,
      reason: "completed_on_time",
    });
  });

  it("awards full XP when completed exactly on the due date", () => {
    expect(computeCompletionXp("large", "2026-06-10", "2026-06-10")).toEqual({
      amount: 50,
      reason: "completed_on_time",
    });
  });

  it("awards half XP (rounded) when completed after the due date", () => {
    expect(computeCompletionXp("medium", "2026-06-10", "2026-06-11")).toEqual({
      amount: 13, // round(25 * 0.5) = round(12.5) = 13
      reason: "completed_late",
    });
    expect(computeCompletionXp("small", "2026-06-10", "2026-06-11")).toEqual({
      amount: 5,
      reason: "completed_late",
    });
    expect(computeCompletionXp("large", "2026-06-10", "2026-06-11")).toEqual({
      amount: 25,
      reason: "completed_late",
    });
  });
});

describe("computeMissPenalty", () => {
  it("returns a negative half-XP penalty per effort tag", () => {
    expect(computeMissPenalty("small")).toBe(-5);
    expect(computeMissPenalty("medium")).toBe(-13);
    expect(computeMissPenalty("large")).toBe(-25);
  });
});

describe("isOverdue", () => {
  it("is true only when pending and due date has passed", () => {
    expect(isOverdue("pending", "2026-06-01", "2026-06-02")).toBe(true);
    expect(isOverdue("pending", "2026-06-02", "2026-06-02")).toBe(false); // due today, not overdue yet
    expect(isOverdue("pending", "2026-06-03", "2026-06-02")).toBe(false); // due in future
    expect(isOverdue("missed", "2026-06-01", "2026-06-02")).toBe(false); // already reconciled
    expect(isOverdue("completed", "2026-06-01", "2026-06-02")).toBe(false);
  });
});

describe("computeStreak", () => {
  const earliest = "2026-06-01";

  it("counts consecutive days with activity", () => {
    const activity = new Set(["2026-06-10", "2026-06-09", "2026-06-08"]);
    const due = new Set<string>();
    expect(computeStreak(activity, due, "2026-06-10", earliest)).toBe(3);
  });

  it("does not break the streak on a gap day with nothing due", () => {
    // 06-09 has no activity and nothing was due that day -> free gap, walk past it
    const activity = new Set(["2026-06-10", "2026-06-08"]);
    const due = new Set<string>(); // nothing due on 06-09
    expect(computeStreak(activity, due, "2026-06-10", earliest)).toBe(2);
  });

  it("breaks the streak on a day something was due and nothing was completed", () => {
    const activity = new Set(["2026-06-10", "2026-06-08"]);
    const due = new Set(["2026-06-09"]); // due on 06-09, no activity that day
    expect(computeStreak(activity, due, "2026-06-10", earliest)).toBe(1);
  });

  it("does not penalize today for having no activity yet", () => {
    const activity = new Set(["2026-06-09"]);
    const due = new Set(["2026-06-10"]); // due today, not yet completed
    expect(computeStreak(activity, due, "2026-06-10", earliest)).toBe(1);
  });

  it("returns 0 when there is no activity at all", () => {
    expect(computeStreak(new Set(), new Set(), "2026-06-10", earliest)).toBe(0);
  });
});

describe("levelFromXp", () => {
  it("starts at level 1 with 0 xp, needing 50 for level 2", () => {
    expect(levelFromXp(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForNextLevel: 50 });
  });

  it("reaches level 2 at exactly 50 xp", () => {
    expect(levelFromXp(50)).toEqual({ level: 2, xpIntoLevel: 0, xpForNextLevel: 150 });
  });

  it("stays at level 2 just below the level-3 threshold", () => {
    expect(levelFromXp(199).level).toBe(2);
  });

  it("reaches level 3 at exactly 200 xp", () => {
    expect(levelFromXp(200).level).toBe(3);
  });

  it("reaches level 5 at exactly 800 xp", () => {
    expect(levelFromXp(800).level).toBe(5);
  });

  it("reaches level 10 at exactly 4050 xp", () => {
    expect(levelFromXp(4050).level).toBe(10);
  });

  it("floors negative total xp at 0 instead of going below level 1", () => {
    expect(levelFromXp(-40)).toEqual({ level: 1, xpIntoLevel: 0, xpForNextLevel: 50 });
  });
});
