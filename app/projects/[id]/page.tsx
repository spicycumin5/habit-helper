import { notFound } from "next/navigation";
import Link from "next/link";
import { getProjectSummary, getMilestonesByProject } from "@/lib/data";
import { addMilestoneAction, updateProjectStatusAction, deleteProjectAction } from "@/app/actions";
import MilestoneRow from "@/components/MilestoneRow";

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = getProjectSummary(id);
  if (!project) notFound();

  const milestones = getMilestonesByProject(id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">{project.name}</h1>
          {project.description && <p className="mt-1 text-sm text-zinc-600">{project.description}</p>}
          <p className="mt-1 text-xs text-zinc-500">
            {project.completedMilestones} / {project.totalMilestones} milestones complete - {project.xp} XP earned
          </p>
        </div>
        <div className="flex items-center gap-2">
          <form action={updateProjectStatusAction} className="flex items-center gap-2">
            <input type="hidden" name="id" value={project.id} />
            <select name="status" defaultValue={project.status} className="rounded border border-zinc-300 px-2 py-1 text-sm">
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
            <button type="submit" className="rounded border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50">
              Update
            </button>
          </form>
          <form action={deleteProjectAction}>
            <input type="hidden" name="id" value={project.id} />
            <button type="submit" className="rounded border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">
              Delete
            </button>
          </form>
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-zinc-700">Milestones</h2>
        {milestones.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">No milestones yet. Add one below.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {milestones.map((milestone) => (
              <MilestoneRow key={milestone.id} milestone={milestone} projectId={project.id} />
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-zinc-700">Add Milestone</h2>
        <form action={addMilestoneAction} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
          <input type="hidden" name="projectId" value={project.id} />
          <div className="flex-1">
            <label className="block text-xs font-medium text-zinc-500">Title</label>
            <input name="title" required className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500">Effort</label>
            <select name="effort" defaultValue="small" className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm">
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500">Due date</label>
            <input type="date" name="dueDate" required className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm" />
          </div>
          <button type="submit" className="rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700">
            Add
          </button>
        </form>
      </div>

      <Link href="/projects" className="text-sm text-zinc-500 hover:text-zinc-700">
        &larr; Back to projects
      </Link>
    </div>
  );
}
