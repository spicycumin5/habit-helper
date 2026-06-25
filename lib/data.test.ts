import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { db } from "@/db/client";
import {
  createProject,
  getProjects,
  getProjectSummaries,
  createMilestone,
  getMilestone,
  completeMilestone,
  reconcileOverdueMilestones,
  getTotalXp,
  getCurrentStreak,
  getRecentActivity,
  getTodaysMilestones,
  getOverdueMilestones,
} from "./data";

function resetDb() {
  db.exec(`DELETE FROM xp_events; DELETE FROM activity_days; DELETE FROM milestones; DELETE FROM projects;`);
}

beforeEach(() => {
  resetDb();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T12:00:00Z")); // pinned "today" for every test
});

afterEach(() => {
  vi.useRealTimers();
});

describe("projects", () => {
  it("creates and lists projects", () => {
    createProject({ name: "Novel draft", description: "first draft" });
    const projects = getProjects();
    expect(projects).toHaveLength(1);
    expect(projects[0].name).toBe("Novel draft");
    expect(projects[0].status).toBe("active");
  });
});

describe("milestone completion", () => {
  it("awards full XP for on-time completion", () => {
    const project = createProject({ name: "App" });
    const milestone = createMilestone({
      projectId: project.id,
      title: "Set up auth",
      effort: "medium",
      dueDate: "2026-06-20",
    });

    completeMilestone(milestone.id);

    expect(getMilestone(milestone.id)?.status).toBe("completed");
    expect(getTotalXp()).toBe(25);
    expect(getRecentActivity()[0]).toMatchObject({ amount: 25, reason: "completed_on_time" });
  });

  it("nets to zero for a late completion of an already-overdue milestone", () => {
    // The penalty and the late credit are equal and opposite by design: finishing late
    // claws back to break-even rather than leaving you stuck at the penalty forever.
    const project = createProject({ name: "App" });
    const milestone = createMilestone({
      projectId: project.id,
      title: "Write outline",
      effort: "medium",
      dueDate: "2026-06-10", // before pinned today (06-15) -> already overdue
    });

    completeMilestone(milestone.id);

    expect(getMilestone(milestone.id)?.status).toBe("completed");
    const activity = getRecentActivity().map((a) => ({ reason: a.reason, amount: a.amount }));
    expect(activity).toEqual([
      { reason: "completed_late", amount: 13 }, // round(25 * 0.5)
      { reason: "missed_penalty", amount: -13 },
    ]);
    expect(getTotalXp()).toBe(0);
  });
});

describe("reconcileOverdueMilestones", () => {
  it("charges a one-time penalty and flips status to missed, idempotently", () => {
    const project = createProject({ name: "App" });
    const milestone = createMilestone({
      projectId: project.id,
      title: "Old task",
      effort: "medium",
      dueDate: "2026-06-01",
    });

    reconcileOverdueMilestones();
    expect(getMilestone(milestone.id)?.status).toBe("missed");
    expect(getTotalXp()).toBe(-13);

    reconcileOverdueMilestones(); // running again must not double-penalize
    expect(getTotalXp()).toBe(-13);
  });

  it("produces the same net outcome whether reconciled explicitly first or only via completeMilestone's internal sweep", () => {
    const project = createProject({ name: "App" });
    const milestone = createMilestone({
      projectId: project.id,
      title: "Old task",
      effort: "medium",
      dueDate: "2026-06-01",
    });

    reconcileOverdueMilestones(); // -13
    completeMilestone(milestone.id); // +13 late credit

    expect(getTotalXp()).toBe(0);
    expect(getMilestone(milestone.id)?.status).toBe("completed");
  });

  it("does not flag milestones due today or in the future", () => {
    const project = createProject({ name: "App" });
    createMilestone({ projectId: project.id, title: "Due today", effort: "small", dueDate: "2026-06-15" });
    createMilestone({ projectId: project.id, title: "Due later", effort: "small", dueDate: "2026-06-20" });

    reconcileOverdueMilestones();

    expect(getTodaysMilestones()).toHaveLength(1);
    expect(getOverdueMilestones()).toHaveLength(0);
  });
});

describe("getProjectSummaries", () => {
  it("aggregates milestone counts and XP per project", () => {
    const project = createProject({ name: "App" });
    const m1 = createMilestone({ projectId: project.id, title: "A", effort: "small", dueDate: "2026-06-20" });
    createMilestone({ projectId: project.id, title: "B", effort: "small", dueDate: "2026-06-21" });
    completeMilestone(m1.id);

    const [summary] = getProjectSummaries();
    expect(summary.totalMilestones).toBe(2);
    expect(summary.completedMilestones).toBe(1);
    expect(summary.xp).toBe(10);
  });
});

describe("getCurrentStreak", () => {
  it("is 1 after completing something today with no other due dates yet", () => {
    const project = createProject({ name: "App" });
    const milestone = createMilestone({ projectId: project.id, title: "Task", effort: "small", dueDate: "2026-06-15" });
    completeMilestone(milestone.id);
    expect(getCurrentStreak()).toBe(1);
  });
});
