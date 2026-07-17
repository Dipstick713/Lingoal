"use client";

import { useEffect, useState } from "react";

// Animates a number from 0 to `value` — used for the XP reward reveal.
export function CountUp({ value, duration = 800, prefix = "" }: { value: number; duration?: number; prefix?: string }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // ease-out for a satisfying deceleration
      const eased = 1 - Math.pow(1 - t, 3);
      setN(Math.round(eased * value));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return (
    <span>
      {prefix}
      {n}
    </span>
  );
}
