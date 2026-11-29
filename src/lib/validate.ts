export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** True for a real calendar date written as YYYY-MM-DD. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Stored business card photos are named "card-<16 hex>.jpg". */
export function isCardFileName(name: unknown): name is string {
  return typeof name === "string" && /^card-[0-9a-f]{16}\.jpg$/.test(name);
}
