"use client";

import { useEffect, useState } from "react";

import { Mascot } from "./Mascot";

// Shown while a request is still pending after a short delay, to explain the
// free-tier backend's cold start (~30–40s) instead of leaving a bare spinner.
export function WakingServerNote({ delayMs = 3500 }: { delayMs?: number }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShow(true), delayMs);
    return () => clearTimeout(t);
  }, [delayMs]);

  if (!show) return null;

  return (
    <div className="mx-auto mt-8 flex max-w-md flex-col items-center rounded-2xl border-2 border-themed bg-surface-alt p-5 text-center">
      <Mascot className="h-16 w-16" mood="happy" />
      <p className="mt-2 font-black">Waking up the server…</p>
      <p className="mt-1 text-sm font-bold text-muted-c">
        The backend sleeps on the free tier, so the first load can take
        ~30–40&nbsp;seconds. Thanks for your patience — it’s snappy after that!
      </p>
    </div>
  );
}
