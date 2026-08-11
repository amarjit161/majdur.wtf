"use client";

import { useEffect, useState } from "react";

/** Local time string like "4:16 pm". Renders null until mounted so the
 * server-rendered markup never disagrees with the client's clock/timezone. */
export function useClock(): string | null {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      const formatted = new Date()
        .toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
        .toLowerCase();
      setTime(formatted);
    };
    update();
    const interval = setInterval(update, 15_000);
    return () => clearInterval(interval);
  }, []);

  return time;
}
