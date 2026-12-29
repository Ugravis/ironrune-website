"use client";

import { useEffect, useState } from "react";

/** Follows `value` up at once, but down only after `ms`. */
export function useLingering(value: boolean, ms = 400) {
  const [lingering, setLingering] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setLingering(value), value ? 0 : ms);
    return () => clearTimeout(timer);
  }, [value, ms]);

  return value || lingering;
}
