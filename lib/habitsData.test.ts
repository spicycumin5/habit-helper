import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { db } from "@/db/client";
import {
  createHabit,
  toggleHabitCompletion,
  getDashboardHabits,
  archiveHabit,
  deleteHabit,
  createGoal,
  getActiveGoals,
  archiveGoal,
  deleteGoal,
} from "./habitsData";

function resetDb() {
  db.exec(`DELETE FROM habit_completions; DELETE FROM habits; DELETE FROM goals;`);
}

beforeEach(() => {
  resetDb();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-25T12:00:00Z")); // a Thursday, pinned "today"
});

afterEach(() => {
  vi.useRealTimers();
});

function findHabit(cadence: "daily" | "weekly" | "monthly", id: string) {
  const habits = getDashboardHabits();
  return habits[cadence].find((h) => h.habit.id === id);
}

describe("habits", () => {
  it("creates a habit and shows it as not done with streak 0", () => {
    const habit = createHabit({ title: "Exercise", cadence: "daily" });
    const entry = findHabit("daily", habit.id);
    expect(entry?.doneThisPeriod).toBe(false);
    expect(entry?.streak).toBe(0);
  });

  it("toggling on marks it done this period and starts a streak of 1", () => {
    const habit = createHabit({ title: "Exercise", cadence: "daily" });
    toggleHabitCompletion(habit.id);
    const entry = findHabit("daily", habit.id);
    expect(entry?.doneThisPeriod).toBe(true);
    expect(entry?.streak).toBe(1);
  });

  it("toggling twice un-marks it (true toggle, not idempotent-only)", () => {
    const habit = createHabit({ title: "Exercise", cadence: "daily" });
    toggleHabitCompletion(habit.id);
    toggleHabitCompletion(habit.id);
    const entry = findHabit("daily", habit.id);
    expect(entry?.doneThisPeriod).toBe(false);
    expect(entry?.streak).toBe(0);
  });

  it("builds a multi-day streak across consecutive completions", () => {
    // Habit must exist before the days it was completed on, so create it first.
    vi.setSystemTime(new Date("2026-06-23T12:00:00Z"));
    const habit = createHabit({ title: "Read", cadence: "daily" });
    toggleHabitCompletion(habit.id);

    vi.setSystemTime(new Date("2026-06-24T12:00:00Z"));
    toggleHabitCompletion(habit.id);

    vi.setSystemTime(new Date("2026-06-25T12:00:00Z"));
    toggleHabitCompletion(habit.id);

    const entry = findHabit("daily", habit.id);
    expect(entry?.streak).toBe(3);
  });

  it("breaks the streak after a skipped day", () => {
    vi.setSystemTime(new Date("2026-06-22T12:00:00Z"));
    const habit = createHabit({ title: "Read", cadence: "daily" });
    toggleHabitCompletion(habit.id);
    // 06-23 skipped
    vi.setSystemTime(new Date("2026-06-24T12:00:00Z"));
    toggleHabitCompletion(habit.id);

    vi.setSystemTime(new Date("2026-06-25T12:00:00Z"));
    const entry = findHabit("daily", habit.id);
    // Yesterday (06-24) was done, so the current run is 1 - the skipped 06-23 stops it there.
    expect(entry?.streak).toBe(1);
  });

  it("tracks weekly and monthly habits independently of daily ones", () => {
    const weekly = createHabit({ title: "Meal prep", cadence: "weekly" });
    const monthly = createHabit({ title: "Budget review", cadence: "monthly" });

    toggleHabitCompletion(weekly.id);
    toggleHabitCompletion(monthly.id);

    expect(findHabit("weekly", weekly.id)?.doneThisPeriod).toBe(true);
    expect(findHabit("monthly", monthly.id)?.doneThisPeriod).toBe(true);
    expect(findHabit("weekly", weekly.id)?.streak).toBe(1);
    expect(findHabit("monthly", monthly.id)?.streak).toBe(1);
  });

  it("archived habits no longer appear on the dashboard", () => {
    const habit = createHabit({ title: "Old habit", cadence: "daily" });
    archiveHabit(habit.id);
    expect(findHabit("daily", habit.id)).toBeUndefined();
  });

  it("deleting a habit removes it and its completions", () => {
    const habit = createHabit({ title: "Temp", cadence: "daily" });
    toggleHabitCompletion(habit.id);
    deleteHabit(habit.id);
    expect(findHabit("daily", habit.id)).toBeUndefined();
    const completions = db.prepare(`SELECT * FROM habit_completions WHERE habit_id = ?`).all(habit.id);
    expect(completions).toHaveLength(0);
  });
});

describe("goals", () => {
  it("creates and lists active goals", () => {
    createGoal({ text: "Become fluent in Spanish" });
    expect(getActiveGoals()).toHaveLength(1);
    expect(getActiveGoals()[0].text).toBe("Become fluent in Spanish");
  });

  it("archiving a goal removes it from the active list", () => {
    const goal = createGoal({ text: "Write a novel" });
    archiveGoal(goal.id);
    expect(getActiveGoals()).toHaveLength(0);
  });

  it("deleting a goal removes it entirely", () => {
    const goal = createGoal({ text: "Run a marathon" });
    deleteGoal(goal.id);
    expect(getActiveGoals()).toHaveLength(0);
  });
});
