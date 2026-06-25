export type Effort = "small" | "medium" | "large";
export type MilestoneStatus = "pending" | "completed" | "missed";
export type ProjectStatus = "active" | "completed" | "archived";
export type XpReason = "completed_on_time" | "completed_late" | "missed_penalty";

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  createdAt: string;
  completedAt: string | null;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  effort: Effort;
  dueDate: string;
  status: MilestoneStatus;
  completedAt: string | null;
  orderIndex: number;
  createdAt: string;
}

export interface XpEvent {
  id: string;
  milestoneId: string | null;
  projectId: string | null;
  amount: number;
  reason: XpReason;
  createdAt: string;
}

export type Cadence = "daily" | "weekly" | "monthly";
export type HabitStatus = "active" | "archived";

export interface Habit {
  id: string;
  title: string;
  description: string | null;
  cadence: Cadence;
  status: HabitStatus;
  createdAt: string;
}

export interface Goal {
  id: string;
  text: string;
  status: HabitStatus;
  createdAt: string;
}
