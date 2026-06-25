import Link from "next/link";
import type { ProjectSummary } from "@/lib/data";

export default function ProjectCard({ project }: { project: ProjectSummary }) {
  const pct =
    project.totalMilestones === 0 ? 0 : Math.round((project.completedMilestones / project.totalMilestones) * 100);

  return (
    <Link
      href={`/projects/${project.id}`}
      className="block rounded-lg border border-zinc-200 bg-white p-4 hover:border-zinc-300 hover:shadow-sm"
    >
      <div className="flex items-center justify-between">
        <span className="font-medium text-zinc-900">{project.name}</span>
        <span className="text-xs uppercase tracking-wide text-zinc-500">{project.status}</span>
      </div>
      {project.description && <p className="mt-1 text-sm text-zinc-600">{project.description}</p>}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
        <div className="h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
        <span>
          {project.completedMilestones} / {project.totalMilestones} milestones
        </span>
        <span>{project.xp} XP</span>
      </div>
    </Link>
  );
}
