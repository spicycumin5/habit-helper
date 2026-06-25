import { toggleHabitCompletionAction, createHabitAction, deleteHabitAction } from "@/app/habitActions";
import type { HabitWithProgress } from "@/lib/habitsData";
import type { Cadence } from "@/lib/types";

const STREAK_LABEL: Record<Cadence, string> = {
  daily: "day streak",
  weekly: "week streak",
  monthly: "month streak",
};

export default function HabitSection({
  title,
  cadence,
  habits,
}: {
  title: string;
  cadence: Cadence;
  habits: HabitWithProgress[];
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-700">{title}</h2>
      {habits.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">No {cadence} habits yet.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {habits.map(({ habit, doneThisPeriod, streak }) => (
            <li
              key={habit.id}
              className="flex items-center justify-between rounded border border-zinc-100 px-3 py-2 text-sm"
            >
              <div className="flex items-center gap-2">
                <form action={toggleHabitCompletionAction}>
                  <input type="hidden" name="id" value={habit.id} />
                  <button
                    type="submit"
                    className={`h-5 w-5 rounded border ${
                      doneThisPeriod ? "border-green-600 bg-green-500" : "border-zinc-300 bg-white"
                    }`}
                    aria-label={doneThisPeriod ? "Mark not done" : "Mark done"}
                  />
                </form>
                <span className={doneThisPeriod ? "text-zinc-400 line-through" : "text-zinc-700"}>
                  {habit.title}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span>
                  {streak} {STREAK_LABEL[cadence]}
                </span>
                <form action={deleteHabitAction}>
                  <input type="hidden" name="id" value={habit.id} />
                  <button type="submit" className="text-zinc-400 hover:text-red-600">
                    Remove
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form action={createHabitAction} className="mt-3 flex gap-2">
        <input type="hidden" name="cadence" value={cadence} />
        <input
          name="title"
          placeholder={`Add a ${cadence} habit...`}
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
