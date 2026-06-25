import { randomUUID } from "crypto";
import { db } from "@/db/client";
import { computeCompletionXp, computeMissPenalty, computeStreak, levelFromXp } from "./gamification";
import { todayISO } from "./dates";
import type { Effort, Milestone, Project, ProjectStatus } from "./types";

interface ProjectRow {
  id: string;
  name: string;
  description: string | null;
  status: string;
  created_at: string;
  completed_at: string | null;
}

interface MilestoneRow {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  effort: string;
  due_date: string;
  status: string;
  completed_at: string | null;
  order_index: number;
  created_at: string;
}

function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: row.status as ProjectStatus,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  };
}

function mapMilestone(row: MilestoneRow): Milestone {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    effort: row.effort as Effort,
    dueDate: row.due_date,
    status: row.status as Milestone["status"],
    completedAt: row.completed_at,
    orderIndex: row.order_index,
    createdAt: row.created_at,
  };
}

/**
 * Sweeps pending milestones whose due date has passed, charges the one-time miss
 * penalty, and flips their status to 'missed'. Idempotent: already-missed rows are
 * untouched. This is the app's only "background job" — it runs lazily on every read.
 */
export function reconcileOverdueMilestones(today: string = todayISO()): void {
  const overdue = db
    .prepare(`SELECT * FROM milestones WHERE status = 'pending' AND due_date < ?`)
    .all(today) as MilestoneRow[];
  if (overdue.length === 0) return;

  const insertXp = db.prepare(
    `INSERT INTO xp_events (id, milestone_id, project_id, amount, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  );
  const markMissed = db.prepare(`UPDATE milestones SET status = 'missed' WHERE id = ?`);

  db.transaction(() => {
    for (const row of overdue) {
      const penalty = computeMissPenalty(row.effort as Effort);
      insertXp.run(randomUUID(), row.id, row.project_id, penalty, "missed_penalty", new Date().toISOString());
      markMissed.run(row.id);
    }
  })();
}

// --- Projects ---

export function createProject(input: { name: string; description?: string | null }): Project {
  const row: ProjectRow = {
    id: randomUUID(),
    name: input.name,
    description: input.description ?? null,
    status: "active",
    created_at: new Date().toISOString(),
    completed_at: null,
  };
  db.prepare(
    `INSERT INTO projects (id, name, description, status, created_at, completed_at)
     VALUES (@id, @name, @description, @status, @created_at, @completed_at)`
  ).run(row);
  return mapProject(row);
}

export function getProjects(): Project[] {
  reconcileOverdueMilestones();
  const rows = db.prepare(`SELECT * FROM projects ORDER BY created_at DESC`).all() as ProjectRow[];
  return rows.map(mapProject);
}

export interface ProjectSummary extends Project {
  totalMilestones: number;
  completedMilestones: number;
  xp: number;
}

export function getProjectSummaries(): ProjectSummary[] {
  reconcileOverdueMilestones();
  const rows = db
    .prepare(
      `SELECT p.*,
              COUNT(m.id) as total_milestones,
              SUM(CASE WHEN m.status = 'completed' THEN 1 ELSE 0 END) as completed_milestones,
              COALESCE((SELECT SUM(amount) FROM xp_events WHERE project_id = p.id), 0) as xp
       FROM projects p
       LEFT JOIN milestones m ON m.project_id = p.id
       GROUP BY p.id
       ORDER BY p.created_at DESC`
    )
    .all() as (ProjectRow & { total_milestones: number; completed_milestones: number | null; xp: number })[];

  return rows.map((row) => ({
    ...mapProject(row),
    totalMilestones: row.total_milestones,
    completedMilestones: row.completed_milestones ?? 0,
    xp: row.xp,
  }));
}

export function getProject(id: string): Project | null {
  reconcileOverdueMilestones();
  const row = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(id) as ProjectRow | undefined;
  return row ? mapProject(row) : null;
}

export function getProjectSummary(id: string): ProjectSummary | null {
  reconcileOverdueMilestones();
  const row = db
    .prepare(
      `SELECT p.*,
              COUNT(m.id) as total_milestones,
              SUM(CASE WHEN m.status = 'completed' THEN 1 ELSE 0 END) as completed_milestones,
              COALESCE((SELECT SUM(amount) FROM xp_events WHERE project_id = p.id), 0) as xp
       FROM projects p
       LEFT JOIN milestones m ON m.project_id = p.id
       WHERE p.id = ?
       GROUP BY p.id`
    )
    .get(id) as (ProjectRow & { total_milestones: number; completed_milestones: number | null; xp: number }) | undefined;

  if (!row) return null;
  return {
    ...mapProject(row),
    totalMilestones: row.total_milestones,
    completedMilestones: row.completed_milestones ?? 0,
    xp: row.xp,
  };
}

export function updateProject(
  id: string,
  input: Partial<{ name: string; description: string | null; status: ProjectStatus }>
): void {
  const current = db.prepare(`SELECT * FROM projects WHERE id = ?`).get(id) as ProjectRow | undefined;
  if (!current) return;

  const next = {
    name: input.name ?? current.name,
    description: input.description !== undefined ? input.description : current.description,
    status: input.status ?? current.status,
  };
  const completedAt = next.status === "completed" ? current.completed_at ?? new Date().toISOString() : null;

  db.prepare(`UPDATE projects SET name = ?, description = ?, status = ?, completed_at = ? WHERE id = ?`).run(
    next.name,
    next.description,
    next.status,
    completedAt,
    id
  );
}

export function deleteProject(id: string): void {
  db.prepare(`DELETE FROM projects WHERE id = ?`).run(id);
}

// --- Milestones ---

export function createMilestone(input: {
  projectId: string;
  title: string;
  description?: string | null;
  effort: Effort;
  dueDate: string;
}): Milestone {
  const row: MilestoneRow = {
    id: randomUUID(),
    project_id: input.projectId,
    title: input.title,
    description: input.description ?? null,
    effort: input.effort,
    due_date: input.dueDate,
    status: "pending",
    completed_at: null,
    order_index: 0,
    created_at: new Date().toISOString(),
  };
  db.prepare(
    `INSERT INTO milestones (id, project_id, title, description, effort, due_date, status, completed_at, order_index, created_at)
     VALUES (@id, @project_id, @title, @description, @effort, @due_date, @status, @completed_at, @order_index, @created_at)`
  ).run(row);
  return mapMilestone(row);
}

export function getMilestonesByProject(projectId: string): Milestone[] {
  reconcileOverdueMilestones();
  const rows = db
    .prepare(`SELECT * FROM milestones WHERE project_id = ? ORDER BY due_date ASC, created_at ASC`)
    .all(projectId) as MilestoneRow[];
  return rows.map(mapMilestone);
}

export function getMilestone(id: string): Milestone | null {
  reconcileOverdueMilestones();
  const row = db.prepare(`SELECT * FROM milestones WHERE id = ?`).get(id) as MilestoneRow | undefined;
  return row ? mapMilestone(row) : null;
}

export function updateMilestone(
  id: string,
  input: Partial<{ title: string; description: string | null; effort: Effort; dueDate: string }>
): void {
  const current = db.prepare(`SELECT * FROM milestones WHERE id = ?`).get(id) as MilestoneRow | undefined;
  if (!current) return;

  const next = {
    title: input.title ?? current.title,
    description: input.description !== undefined ? input.description : current.description,
    effort: input.effort ?? (current.effort as Effort),
    due_date: input.dueDate ?? current.due_date,
  };

  db.prepare(`UPDATE milestones SET title = ?, description = ?, effort = ?, due_date = ? WHERE id = ?`).run(
    next.title,
    next.description,
    next.effort,
    next.due_date,
    id
  );
}

export function deleteMilestone(id: string): void {
  db.prepare(`DELETE FROM milestones WHERE id = ?`).run(id);
}

/**
 * Marks a milestone complete and charges XP based on due date vs. today. Reconciles first
 * so a never-before-seen overdue item is always penalized before being credited, regardless
 * of call order — completing late nets back to 0 (penalty cancels late credit), never a net
 * positive that would reward ignoring a deadline over hitting it.
 */
export function completeMilestone(id: string): void {
  reconcileOverdueMilestones();
  const row = db.prepare(`SELECT * FROM milestones WHERE id = ?`).get(id) as MilestoneRow | undefined;
  if (!row || row.status === "completed") return;

  const now = new Date();
  const nowISO = now.toISOString();
  const today = todayISO();
  const { amount, reason } = computeCompletionXp(row.effort as Effort, row.due_date, today);

  db.transaction(() => {
    db.prepare(`UPDATE milestones SET status = 'completed', completed_at = ? WHERE id = ?`).run(nowISO, id);
    db.prepare(
      `INSERT INTO xp_events (id, milestone_id, project_id, amount, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(randomUUID(), row.id, row.project_id, amount, reason, nowISO);
    db.prepare(`INSERT OR IGNORE INTO activity_days (date) VALUES (?)`).run(today);
  })();
}

// --- Aggregates / dashboard ---

export function getTotalXp(): number {
  const row = db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM xp_events`).get() as { total: number };
  return row.total;
}

export function getCurrentStreak(): number {
  reconcileOverdueMilestones();
  const activityRows = db.prepare(`SELECT date FROM activity_days`).all() as { date: string }[];
  const dueRows = db.prepare(`SELECT DISTINCT due_date FROM milestones`).all() as { due_date: string }[];

  const activityDates = new Set(activityRows.map((r) => r.date));
  const dueDates = new Set(dueRows.map((r) => r.due_date));
  const today = todayISO();

  let earliest = today;
  for (const d of activityDates) if (d < earliest) earliest = d;
  for (const d of dueDates) if (d < earliest) earliest = d;

  return computeStreak(activityDates, dueDates, today, earliest);
}

export interface ActivityEntry {
  id: string;
  amount: number;
  reason: string;
  createdAt: string;
  milestoneTitle: string | null;
  projectName: string | null;
}

export function getRecentActivity(limit = 15): ActivityEntry[] {
  const rows = db
    .prepare(
      `SELECT xp.id, xp.amount, xp.reason, xp.created_at,
              m.title as milestone_title, p.name as project_name
       FROM xp_events xp
       LEFT JOIN milestones m ON m.id = xp.milestone_id
       LEFT JOIN projects p ON p.id = xp.project_id
       ORDER BY xp.created_at DESC
       LIMIT ?`
    )
    .all(limit) as {
    id: string;
    amount: number;
    reason: string;
    created_at: string;
    milestone_title: string | null;
    project_name: string | null;
  }[];

  return rows.map((row) => ({
    id: row.id,
    amount: row.amount,
    reason: row.reason,
    createdAt: row.created_at,
    milestoneTitle: row.milestone_title,
    projectName: row.project_name,
  }));
}

export function getTodaysMilestones(): Milestone[] {
  reconcileOverdueMilestones();
  const today = todayISO();
  const rows = db
    .prepare(`SELECT * FROM milestones WHERE status = 'pending' AND due_date = ? ORDER BY created_at ASC`)
    .all(today) as MilestoneRow[];
  return rows.map(mapMilestone);
}

export function getOverdueMilestones(): Milestone[] {
  reconcileOverdueMilestones();
  const rows = db.prepare(`SELECT * FROM milestones WHERE status = 'missed' ORDER BY due_date ASC`).all() as MilestoneRow[];
  return rows.map(mapMilestone);
}

export function getActivityDaysSince(daysBack: number): Set<string> {
  const rows = db.prepare(`SELECT date FROM activity_days WHERE date >= date('now', ?)`).all(`-${daysBack} days`) as {
    date: string;
  }[];
  return new Set(rows.map((r) => r.date));
}

export interface XpHistoryPoint {
  date: string;
  cumulativeXp: number;
}

export function getXpHistory(): XpHistoryPoint[] {
  const rows = db
    .prepare(
      `SELECT substr(created_at, 1, 10) as date, SUM(amount) as daily
       FROM xp_events
       GROUP BY date
       ORDER BY date ASC`
    )
    .all() as { date: string; daily: number }[];

  let running = 0;
  return rows.map((row) => {
    running += row.daily;
    return { date: row.date, cumulativeXp: running };
  });
}

export function getDashboardData() {
  reconcileOverdueMilestones();
  const totalXp = getTotalXp();
  return {
    totalXp,
    level: levelFromXp(totalXp),
    streak: getCurrentStreak(),
    todaysMilestones: getTodaysMilestones(),
    overdueMilestones: getOverdueMilestones(),
    recentActivity: getRecentActivity(),
    activityDays: getActivityDaysSince(84),
    xpHistory: getXpHistory(),
  };
}
