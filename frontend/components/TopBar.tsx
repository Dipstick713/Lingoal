"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useMe } from "@/lib/queries";
import { sfxEnabled, setSfxEnabled } from "@/lib/sfx";
import { useTheme } from "@/lib/theme";
import { FlameIcon, GemIcon, HeartIcon } from "./Icons";

function Pill({
  icon,
  value,
  color,
  href,
  dim,
}: {
  icon: React.ReactNode;
  value: React.ReactNode;
  color: string;
  href?: string;
  dim?: boolean;
}) {
  const inner = (
    <div
      className={`flex items-center gap-1.5 font-extrabold ${dim ? "opacity-40" : ""}`}
      style={{ color }}
    >
      {icon}
      <span className="text-lg tabular-nums">{value}</span>
    </div>
  );
  return href ? (
    <Link href={href} className="transition-transform hover:scale-110">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export function TopBar() {
  const { data: me } = useMe();
  const { theme, toggle } = useTheme();
  const [sound, setSound] = useState(true);
  useEffect(() => setSound(sfxEnabled()), []);
  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    setSfxEnabled(next);
  };

  return (
    <header className="sticky top-0 z-30 border-b-2 border-themed bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2 text-2xl font-black text-feather">
          <span className="hidden sm:inline">🦉</span>
          <span className="tracking-tight">lingoal</span>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <Pill
            icon={<FlameIcon className="h-6 w-6" />}
            value={me?.streak_count ?? 0}
            color="var(--color-fox)"
            dim={!me?.streak_active_today}
          />
          <Pill
            icon={<GemIcon className="h-6 w-6" />}
            value={me?.gems ?? 0}
            color="var(--color-macaw)"
            href="/shop"
          />
          <Pill
            icon={<HeartIcon className="h-6 w-6" />}
            value={me?.hearts ?? 0}
            color="var(--color-cardinal)"
            href="/shop"
          />
          <button
            onClick={toggleSound}
            aria-label="Toggle sound effects"
            className="text-xl transition-transform hover:scale-110"
          >
            {sound ? "🔊" : "🔇"}
          </button>
          <button
            onClick={toggle}
            aria-label="Toggle theme"
            className="text-xl transition-transform hover:scale-110"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </div>
    </header>
  );
}
