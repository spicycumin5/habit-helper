import { createProjectAction } from "@/app/actions";

export default function NewProjectPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-zinc-900">New Project</h1>
      <form action={createProjectAction} className="flex flex-col gap-6">
        <div>
          <label className="block text-sm font-medium text-zinc-700">Name</label>
          <input name="name" required className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-zinc-700">Description</label>
          <textarea name="description" rows={2} className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm" />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-zinc-700">Milestones (optional, you can add more later)</h2>
          <div className="mt-2 flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-2 rounded border border-zinc-200 p-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-zinc-500">Title</label>
                  <input name={`title_${i}`} className="mt-1 w-full rounded border border-zinc-300 px-2 py-1 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-500">Effort</label>
                  <select
                    name={`effort_${i}`}
                    defaultValue="small"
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
                    name={`dueDate_${i}`}
                    className="mt-1 rounded border border-zinc-300 px-2 py-1 text-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <button type="submit" className="rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700">
            Create Project
          </button>
        </div>
      </form>
    </div>
  );
}
