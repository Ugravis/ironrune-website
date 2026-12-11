import { ADMIN_PERIODS, type AdminPeriod, adminPeriodSchema } from "@ironrune/shared";

/** Relative change, or null when there is nothing to compare with. */
export function relativeDelta(current: number, previous: number): number | null {
  return previous === 0 ? null : (current - previous) / previous;
}

export const DELTA_FORMAT = { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 0 } as const;

/** `?days=` from the URL, falling back to 30 when missing or unknown. */
export function parsePeriod(value: string | string[] | undefined): AdminPeriod {
  const parsed = adminPeriodSchema.safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? (parsed.data as AdminPeriod) : 30;
}

export { ADMIN_PERIODS };
