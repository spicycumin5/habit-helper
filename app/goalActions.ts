"use server";

import { revalidatePath } from "next/cache";
import { createGoal, archiveGoal, deleteGoal } from "@/lib/habitsData";

export async function createGoalAction(formData: FormData) {
  const text = String(formData.get("text") ?? "").trim();
  if (!text) return;

  createGoal({ text });
  revalidatePath("/");
}

export async function archiveGoalAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  archiveGoal(id);
  revalidatePath("/");
}

export async function deleteGoalAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  deleteGoal(id);
  revalidatePath("/");
}
