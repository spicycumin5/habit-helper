import { createGoalAction, deleteGoalAction } from "@/app/goalActions";
import type { Goal } from "@/lib/types";

export default function GoalsCard({ goals }: { goals: Goal[] }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-700">Bigger Picture Goals</h2>
      {goals.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">No goals yet. Add a reminder of what you&apos;re working toward.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1">
          {goals.map((goal) => (
            <li
              key={goal.id}
              className="flex items-center justify-between rounded border border-zinc-100 px-3 py-2 text-sm"
            >
              <span className="text-zinc-700">{goal.text}</span>
              <form action={deleteGoalAction}>
                <input type="hidden" name="id" value={goal.id} />
                <button type="submit" className="text-xs text-zinc-400 hover:text-red-600">
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form action={createGoalAction} className="mt-3 flex gap-2">
        <input
          name="text"
          placeholder="Add a goal..."
          required
          className="flex-1 rounded border border-zinc-300 px-2 py-1 text-sm"
        />
        <button
          type="submit"
          className="rounded bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700"
        >
          Add
        </button>
      </form>
    </div>
  );
}
