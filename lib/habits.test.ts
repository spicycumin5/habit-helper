import { describe, it, expect } from "vitest";
import { currentPeriodKey, previousPeriodKey } from "./habitDates";
import { computeHabitStreak } from "./habits";
import { addDaysISO } from "./dates";

describe("daily period keys", () => {
  it("uses the date itself as the key", () => {
    expect(currentPeriodKey("daily", "2026-06-25")).toBe("2026-06-25");
  });

  it("steps back one day", () => {
    expect(previousPeriodKey("daily", "2026-06-25")).toBe("2026-06-24");
  });
});

describe("weekly period keys", () => {
  it("buckets a 7-day window starting from the epoch Monday", () => {
    expect(currentPeriodKey("weekly", "1970-01-05")).toBe("W000000"); // the epoch Monday itself
    expect(currentPeriodKey("weekly", "1970-01-11")).toBe("W000000"); // Sunday, same week
    expect(currentPeriodKey("weekly", "1970-01-12")).toBe("W000001"); // next Monday, new week
  });

  it("advancing exactly 7 days moves to the next week, and previousPeriodKey reverses it", () => {
    const day = "2026-06-25";
    const nextWeekDay = addDaysISO(day, 7);
    const key1 = currentPeriodKey("weekly", day);
    const key2 = currentPeriodKey("weekly", nextWeekDay);
    expect(key2).not.toBe(key1);
    expect(previousPeriodKey("weekly", key2)).toBe(key1);
  });
});

describe("monthly period keys", () => {
  it("uses YYYY-MM as the key", () => {
    expect(currentPeriodKey("monthly", "2026-06-25")).toBe("2026-06");
  });

  it("steps back within the same year", () => {
    expect(previousPeriodKey("monthly", "2026-06")).toBe("2026-05");
  });

  it("steps back across a year boundary", () => {
    expect(previousPeriodKey("monthly", "2026-01")).toBe("2025-12");
  });
});

describe("computeHabitStreak", () => {
  it("counts consecutive completed periods walking back from current", () => {
    const completed = new Set(["2026-06-25", "2026-06-24", "2026-06-23"]);
    expect(computeHabitStreak(completed, "2026-06-25", "daily", "2026-06-01")).toBe(3);
  });

  it("does not penalize the current period for not yet being done", () => {
    const completed = new Set(["2026-06-24", "2026-06-23"]);
    expect(computeHabitStreak(completed, "2026-06-25", "daily", "2026-06-01")).toBe(2);
  });

  it("breaks the streak on the first incomplete prior period", () => {
    const completed = new Set(["2026-06-25", "2026-06-23"]); // gap on 06-24
    expect(computeHabitStreak(completed, "2026-06-25", "daily", "2026-06-01")).toBe(1);
  });

  it("returns 0 when nothing has been completed", () => {
    expect(computeHabitStreak(new Set(), "2026-06-25", "daily", "2026-06-01")).toBe(0);
  });

  it("works for weekly cadence using period keys directly", () => {
    const completed = new Set(["W000002", "W000001", "W000000"]);
    expect(computeHabitStreak(completed, "W000002", "weekly", "W000000")).toBe(3);
  });

  it("works for monthly cadence across a year boundary", () => {
    const completed = new Set(["2026-01", "2025-12", "2025-11"]);
    expect(computeHabitStreak(completed, "2026-01", "monthly", "2025-01")).toBe(3);
  });
});
