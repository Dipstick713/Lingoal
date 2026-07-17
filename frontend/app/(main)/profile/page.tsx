"use client";

import { BoltIcon, CrownIcon, FlameIcon, StarIcon } from "@/components/Icons";
import { Mascot } from "@/components/Mascot";
import { useAchievements, useMe } from "@/lib/queries";
import type { Achievement } from "@/lib/types";

const TIER_COLORS: Record<string, string> = {
  bronze: "#cd7f32",
  silver: "#9ca3af",
  gold: "#ffc800",
};

export default function ProfilePage() {
  const { data: me } = useMe();
  const { data: achievements } = useAchievements();

  if (!me) return null;

  const joined = me.last_active_date ? "Active learner" : "New learner";
  const stats = [
    { icon: <FlameIcon className="h-7 w-7" />, label: "Day streak", value: me.streak_count, color: "var(--color-fox)" },
    { icon: <BoltIcon className="h-7 w-7" />, label: "Total XP", value: me.total_xp, color: "var(--color-bee)" },
    { icon: <StarIcon className="h-7 w-7" />, label: "Level", value: me.level, color: "var(--color-beetle)" },
    { icon: <CrownIcon className="h-7 w-7" />, label: "Longest streak", value: me.longest_streak, color: "var(--color-feather)" },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header card */}
      <div className="mb-6 flex items-center gap-5 rounded-3xl border-2 border-themed bg-raised p-6">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-feather/15 text-6xl">
          {me.avatar}
        </div>
        <div>
          <h1 className="text-3xl font-black">{me.display_name}</h1>
          <p className="font-bold text-muted-c">@{me.username} · {joined}</p>
          <div className="mt-1 flex items-center gap-1 font-black text-bee">
            <StarIcon className="h-5 w-5" /> Level {me.level}
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <h2 className="mb-3 text-xl font-black">Statistics</h2>
      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-3 rounded-2xl border-2 border-themed p-4">
            <span style={{ color: s.color }}>{s.icon}</span>
            <div>
              <p className="text-2xl font-black leading-none">{s.value}</p>
              <p className="text-xs font-bold text-muted-c">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Achievements */}
      <h2 className="mb-3 text-xl font-black">Achievements</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {achievements?.map((a) => (
          <AchievementCard key={a.code} a={a} />
        ))}
      </div>

      <div className="mt-10 flex flex-col items-center">
        <Mascot className="h-20 w-20" mood="happy" />
        <p className="mt-2 font-bold text-muted-c">Keep it up!</p>
      </div>
    </div>
  );
}

function AchievementCard({ a }: { a: Achievement }) {
  const pct = Math.min(100, Math.round((100 * a.progress) / a.threshold));
  const color = TIER_COLORS[a.tier] ?? "#ffc800";
  return (
    <div
      className={`flex items-center gap-4 rounded-2xl border-2 p-4 ${a.unlocked ? "" : "opacity-70"}`}
      style={{ borderColor: a.unlocked ? color : "var(--border)" }}
    >
      <div
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-3xl"
        style={{ background: a.unlocked ? `${color}22` : "var(--surface-alt)", filter: a.unlocked ? "none" : "grayscale(1)" }}
      >
        {a.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between">
          <h3 className="font-black">{a.title}</h3>
          {a.unlocked && <span className="text-xs font-black uppercase" style={{ color }}>{a.tier}</span>}
        </div>
        <p className="text-sm font-bold text-muted-c">{a.description}</p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-alt">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
        </div>
        <p className="mt-1 text-xs font-bold text-muted-c">
          {Math.min(a.progress, a.threshold)} / {a.threshold}
        </p>
      </div>
    </div>
  );
}
