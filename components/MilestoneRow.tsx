"use client";

import { useState } from "react";
import { completeMilestoneAction, editMilestoneAction, deleteMilestoneAction } from "@/app/actions";
import type { Milestone } from "@/lib/types";

const STATUS_STYLES: Record<Milestone["status"], string> = {
  pending: "bg-blue-50 text-blue-700 ring-blue-200",
  completed: "bg-green-50 text-green-700 ring-green-200",
  missed: "bg-red-50 text-red-700 ring-red-200",
};

const EFFORT_LABEL: Record<Milestone["effort"], string> = {
  small: "Small (10 XP)",
  medium: "Medium (25 XP)",
  large: "Large (50 XP)",
};

export default function MilestoneRow({ milestone, projectId }: { milestone: Milestone; projectId: string }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="rounded-lg border border-zinc-200 bg-white p-4">
        <form
          action={async (formData) => {
            await editMilestoneAction(formData);
            setEditing(false);
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <input type="hidden" name="id" value={milestone.id} />
          <input type="hidden" name="projectId" value={projectId} />
          <div className="flex-1">
            <label className="block text-xs font-medium text-zinc-500">Title</label>
            <input
              name="title"
              defaultValue={milestone.title}
              className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500">Effort</label>
            <select
              name="effort"
              defaultValue={milestone.effort}
              className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm"
            >
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500">Due date</label>
            <input
              type="date"
              name="dueDate"
              defaultValue={milestone.dueDate}
              className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[milestone.status]}`}
          >
            {milestone.status}
          </span>
          <span className="text-sm font-medium text-zinc-900">{milestone.title}</span>
        </div>
        <div className="text-xs text-zinc-500">
          Due {milestone.dueDate} - {EFFORT_LABEL[milestone.effort]}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {milestone.status !== "completed" && (
          <form action={completeMilestoneAction}>
            <input type="hidden" name="id" value={milestone.id} />
            <input type="hidden" name="projectId" value={projectId} />
            <button
              type="submit"
              className="rounded bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-500"
            >
              Complete
            </button>
          </form>
        )}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50"
        >
          Edit
        </button>
        <form
          action={async (formData) => {
            if (!window.confirm(`Delete "${milestone.title}"?`)) return;
            await deleteMilestoneAction(formData);
          }}
        >
          <input type="hidden" name="id" value={milestone.id} />
          <input type="hidden" name="projectId" value={projectId} />
          <button
            type="submit"
            className="rounded border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </form>
      </div>
    </li>
  );
}
