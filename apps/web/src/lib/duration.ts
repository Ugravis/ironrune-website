/** Splits a duration for the `Admin.duration` message ("12 min 05 s"). */
export function durationParts(ms: number) {
  const total = Math.round(ms / 1000);
  return { minutes: Math.floor(total / 60), seconds: String(total % 60).padStart(2, "0") };
}
