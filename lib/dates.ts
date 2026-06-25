// ISO date strings (YYYY-MM-DD) sort and compare correctly as plain strings,
// so most of this module avoids Date math entirely.

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(dateISO: string, days: number): string {
  const d = new Date(`${dateISO}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

export function subtractDayISO(dateISO: string): string {
  return addDaysISO(dateISO, -1);
}
