import Link from "next/link";
import type { Milestone } from "@/lib/types";

export default function Banner({ overdue, dueToday }: { overdue: Milestone[]; dueToday: Milestone[] }) {
  if (overdue.length === 0 && dueToday.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      {overdue.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span className="font-semibold">
            {overdue.length} milestone{overdue.length === 1 ? "" : "s"} overdue.
          </span>{" "}
          {overdue.map((m) => (
            <Link key={m.id} href={`/projects/${m.projectId}`} className="mr-2 underline">
              {m.title}
            </Link>
          ))}
        </div>
      )}
      {dueToday.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <span className="font-semibold">
            {dueToday.length} due today.
          </span>{" "}
          {dueToday.map((m) => (
            <Link key={m.id} href={`/projects/${m.projectId}`} className="mr-2 underline">
              {m.title}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
