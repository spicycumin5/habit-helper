import { addDaysISO } from "./dates";
import type { Cadence } from "./types";

const EPOCH_MONDAY_MS = new Date("1970-01-05T00:00:00Z").getTime();
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

function dailyKey(dateISO: string): string {
  return dateISO;
}

function weeklyKey(dateISO: string): string {
  const ms = new Date(`${dateISO}T00:00:00Z`).getTime();
  const weekIndex = Math.floor((ms - EPOCH_MONDAY_MS) / MS_PER_WEEK);
  return `W${String(weekIndex).padStart(6, "0")}`;
}

function monthlyKey(dateISO: string): string {
  return dateISO.slice(0, 7);
}

export function currentPeriodKey(cadence: Cadence, todayISO: string): string {
  switch (cadence) {
    case "daily":
      return dailyKey(todayISO);
    case "weekly":
      return weeklyKey(todayISO);
    case "monthly":
      return monthlyKey(todayISO);
  }
}

export function previousPeriodKey(cadence: Cadence, key: string): string {
  switch (cadence) {
    case "daily":
      return addDaysISO(key, -1);
    case "weekly": {
      const weekIndex = Number(key.slice(1));
      return `W${String(weekIndex - 1).padStart(6, "0")}`;
    }
    case "monthly": {
      const [year, month] = key.split("-").map(Number);
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      return `${prevYear}-${String(prevMonth).padStart(2, "0")}`;
    }
  }
}
