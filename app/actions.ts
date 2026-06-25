"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createProject,
  createMilestone,
  completeMilestone,
  updateMilestone,
  deleteMilestone,
  updateProject,
  deleteProject,
} from "@/lib/data";
import type { Effort, ProjectStatus } from "@/lib/types";

function revalidateProjectViews(projectId: string) {
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
}

export async function createProjectAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const description = String(formData.get("description") ?? "").trim() || null;
  const project = createProject({ name, description });

  let i = 0;
  while (formData.has(`title_${i}`)) {
    const title = String(formData.get(`title_${i}`) ?? "").trim();
    const dueDate = String(formData.get(`dueDate_${i}`) ?? "");
    const effort = String(formData.get(`effort_${i}`) ?? "small") as Effort;
    if (title && dueDate) {
      createMilestone({ projectId: project.id, title, effort, dueDate });
    }
    i++;
  }

  revalidatePath("/projects");
  redirect(`/projects/${project.id}`);
}

export async function addMilestoneAction(formData: FormData) {
  const projectId = String(formData.get("projectId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const dueDate = String(formData.get("dueDate") ?? "");
  const effort = String(formData.get("effort") ?? "small") as Effort;
  if (!projectId || !title || !dueDate) return;

  createMilestone({ projectId, title, effort, dueDate });
  revalidateProjectViews(projectId);
}

export async function editMilestoneAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const dueDate = String(formData.get("dueDate") ?? "");
  const effort = String(formData.get("effort") ?? "") as Effort;
  if (!id) return;

  updateMilestone(id, {
    title: title || undefined,
    dueDate: dueDate || undefined,
    effort: effort || undefined,
  });
  revalidateProjectViews(projectId);
}

export async function completeMilestoneAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  if (!id) return;

  completeMilestone(id);
  revalidateProjectViews(projectId);
}

export async function deleteMilestoneAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const projectId = String(formData.get("projectId") ?? "");
  if (!id) return;

  deleteMilestone(id);
  revalidateProjectViews(projectId);
}

export async function updateProjectStatusAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as ProjectStatus;
  if (!id || !status) return;

  updateProject(id, { status });
  revalidateProjectViews(id);
}

export async function deleteProjectAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  deleteProject(id);
  revalidatePath("/projects");
  redirect("/projects");
}
