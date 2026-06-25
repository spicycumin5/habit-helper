"use server";

import { revalidatePath } from "next/cache";
import { createHabit, toggleHabitCompletion, archiveHabit, deleteHabit } from "@/lib/habitsData";
import type { Cadence } from "@/lib/types";

export async function createHabitAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const cadence = String(formData.get("cadence") ?? "") as Cadence;
  if (!title || !cadence) return;
  const description = String(formData.get("description") ?? "").trim() || null;

  createHabit({ title, description, cadence });
  revalidatePath("/");
}

export async function toggleHabitCompletionAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  toggleHabitCompletion(id);
  revalidatePath("/");
}

export async function archiveHabitAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  archiveHabit(id);
  revalidatePath("/");
}

export async function deleteHabitAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  deleteHabit(id);
  revalidatePath("/");
}
