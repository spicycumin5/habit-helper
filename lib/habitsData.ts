import { randomUUID } from "crypto";
import { db } from "@/db/client";
import { currentPeriodKey } from "./habitDates";
import { computeHabitStreak } from "./habits";
import { todayISO } from "./dates";
import type { Cadence, Habit, HabitStatus, Goal } from "./types";

interface HabitRow {
  id: string;
  title: string;
  description: string | null;
  cadence: string;
  status: string;
  created_at: string;
}

function mapHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    cadence: row.cadence as Cadence,
    status: row.status as HabitStatus,
    createdAt: row.created_at,
  };
}

interface GoalRow {
  id: string;
  text: string;
  status: string;
  created_at: string;
}

function mapGoal(row: GoalRow): Goal {
  return { id: row.id, text: row.text, status: row.status as HabitStatus, createdAt: row.created_at };
}

// --- Habits ---

export function createHabit(input: { title: string; description?: string | null; cadence: Cadence }): Habit {
  const row: HabitRow = {
    id: randomUUID(),
    title: input.title,
    description: input.description ?? null,
    cadence: input.cadence,
    status: "active",
    created_at: new Date().toISOString(),
  };
  db.prepare(
    `INSERT INTO habits (id, title, description, cadence, status, created_at)
     VALUES (@id, @title, @description, @cadence, @status, @created_at)`
  ).run(row);
  return mapHabit(row);
}

export function archiveHabit(id: string): void {
  db.prepare(`UPDATE habits SET status = 'archived' WHERE id = ?`).run(id);
}

export function deleteHabit(id: string): void {
  db.prepare(`DELETE FROM habits WHERE id = ?`).run(id);
}

export function toggleHabitCompletion(id: string): void {
  const habit = db.prepare(`SELECT * FROM habits WHERE id = ?`).get(id) as HabitRow | undefined;
  if (!habit) return;

  const periodKey = currentPeriodKey(habit.cadence as Cadence, todayISO());
  const existing = db
    .prepare(`SELECT id FROM habit_completions WHERE habit_id = ? AND period_key = ?`)
    .get(id, periodKey) as { id: string } | undefined;

  if (existing) {
    db.prepare(`DELETE FROM habit_completions WHERE id = ?`).run(existing.id);
  } else {
    db.prepare(`INSERT INTO habit_completions (id, habit_id, period_key, completed_at) VALUES (?, ?, ?, ?)`).run(
      randomUUID(),
      id,
      periodKey,
      new Date().toISOString()
    );
  }
}

function getHabitStreak(row: HabitRow): number {
  const rows = db.prepare(`SELECT period_key FROM habit_completions WHERE habit_id = ?`).all(row.id) as {
    period_key: string;
  }[];
  const completed = new Set(rows.map((r) => r.period_key));
  const cadence = row.cadence as Cadence;
  const current = currentPeriodKey(cadence, todayISO());
  const earliest = currentPeriodKey(cadence, row.created_at.slice(0, 10));
  return computeHabitStreak(completed, current, cadence, earliest);
}

export interface HabitWithProgress {
  habit: Habit;
  doneThisPeriod: boolean;
  streak: number;
}

function withProgress(row: HabitRow): HabitWithProgress {
  const periodKey = currentPeriodKey(row.cadence as Cadence, todayISO());
  const done = db
    .prepare(`SELECT 1 FROM habit_completions WHERE habit_id = ? AND period_key = ?`)
    .get(row.id, periodKey);
  return {
    habit: mapHabit(row),
    doneThisPeriod: Boolean(done),
    streak: getHabitStreak(row),
  };
}

export interface DashboardHabits {
  daily: HabitWithProgress[];
  weekly: HabitWithProgress[];
  monthly: HabitWithProgress[];
}

export function getDashboardHabits(): DashboardHabits {
  const rows = db.prepare(`SELECT * FROM habits WHERE status = 'active' ORDER BY created_at ASC`).all() as HabitRow[];
  const result: DashboardHabits = { daily: [], weekly: [], monthly: [] };
  for (const row of rows) {
    result[row.cadence as Cadence].push(withProgress(row));
  }
  return result;
}

// --- Goals ---

export function createGoal(input: { text: string }): Goal {
  const row: GoalRow = {
    id: randomUUID(),
    text: input.text,
    status: "active",
    created_at: new Date().toISOString(),
  };
  db.prepare(`INSERT INTO goals (id, text, status, created_at) VALUES (@id, @text, @status, @created_at)`).run(row);
  return mapGoal(row);
}

export function getActiveGoals(): Goal[] {
  const rows = db.prepare(`SELECT * FROM goals WHERE status = 'active' ORDER BY created_at ASC`).all() as GoalRow[];
  return rows.map(mapGoal);
}

export function archiveGoal(id: string): void {
  db.prepare(`UPDATE goals SET status = 'archived' WHERE id = ?`).run(id);
}

export function deleteGoal(id: string): void {
  db.prepare(`DELETE FROM goals WHERE id = ?`).run(id);
}
