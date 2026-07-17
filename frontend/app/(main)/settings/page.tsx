"use client";

import { useEffect, useState } from "react";

import { useMe, useSetDate, useUpdateSettings } from "@/lib/queries";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";

const AVATARS = ["🦉", "🦊", "🐼", "🐧", "🦁", "🐨", "🐵", "🐸", "🐯"];
const GOALS = [
  { xp: 20, label: "Casual" },
  { xp: 50, label: "Regular" },
  { xp: 100, label: "Serious" },
  { xp: 200, label: "Intense" },
];

export default function SettingsPage() {
  const { data: me } = useMe();
  const update = useUpdateSettings();
  const setDate = useSetDate();
  const { theme, toggle } = useTheme();

  const [name, setName] = useState("");
  useEffect(() => setName(me?.display_name ?? ""), [me?.display_name]);

  if (!me) return null;

  const saveName = async () => {
    if (!name.trim() || name === me.display_name) return;
    await update.mutateAsync({ display_name: name.trim() });
    toast.success("Name updated");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-3xl font-black">Settings</h1>

      {/* Profile */}
      <Section title="Profile">
        <label className="block text-sm font-black text-muted-c">Display name</label>
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 rounded-xl border-2 border-themed bg-surface-alt px-4 py-2.5 font-bold outline-none focus:border-macaw"
          />
          <button onClick={saveName} className="duo-btn duo-btn-green">Save</button>
        </div>

        <label className="mt-4 block text-sm font-black text-muted-c">Avatar</label>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((a) => (
            <button
              key={a}
              onClick={() => update.mutate({ avatar: a })}
              className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 text-2xl ${
                me.avatar === a ? "border-feather bg-feather/10" : "border-themed"
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </Section>

      {/* Daily goal */}
      <Section title="Daily goal">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GOALS.map((g) => (
            <button
              key={g.xp}
              onClick={() => {
                update.mutate({ daily_goal_xp: g.xp });
                toast.success(`Goal set to ${g.xp} XP`);
              }}
              className={`rounded-xl border-2 p-3 text-center font-black ${
                me.daily_goal_xp === g.xp ? "border-feather bg-feather/10 text-feather" : "border-themed"
              }`}
            >
              <div className="text-lg">{g.xp} XP</div>
              <div className="text-xs font-bold text-muted-c">{g.label}</div>
            </button>
          ))}
        </div>
      </Section>

      {/* Appearance */}
      <Section title="Appearance">
        <div className="flex items-center justify-between">
          <span className="font-bold">Dark mode</span>
          <button
            onClick={toggle}
            className={`relative h-8 w-14 rounded-full transition-colors ${theme === "dark" ? "bg-feather" : "bg-swan"}`}
          >
            <span
              className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${theme === "dark" ? "left-7" : "left-1"}`}
            />
          </button>
        </div>
      </Section>

      {/* Testable day logic */}
      <Section title="Developer · Streak testing">
        <p className="mb-3 text-sm font-bold text-muted-c">
          Simulate the current date to test streak logic. Complete a lesson after
          advancing a day to see the streak grow.
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => { setDate.mutate(nextDay(me.last_active_date, 1)); toast.info("Advanced 1 day"); }} className="duo-btn duo-btn-blue">
            +1 day
          </button>
          <button onClick={() => { setDate.mutate(nextDay(me.last_active_date, 3)); toast.info("Advanced 3 days (gap)"); }} className="duo-btn duo-btn-red">
            +3 days (break streak)
          </button>
          <button onClick={() => { setDate.mutate(null); toast.info("Reset to real date"); }} className="duo-btn duo-btn-ghost">
            Reset date
          </button>
        </div>
      </Section>

      {/* Placeholders */}
      <Section title="More">
        {["Notifications", "Account", "Privacy settings", "Help center"].map((label) => (
          <div key={label} className="flex items-center justify-between border-b border-themed py-3 last:border-0">
            <span className="font-bold">{label}</span>
            <span className="text-xs font-black uppercase text-hare">Coming soon</span>
          </div>
        ))}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border-2 border-themed p-5">
      <h2 className="mb-3 text-lg font-black">{title}</h2>
      {children}
    </section>
  );
}

// Compute an ISO date `days` after the last active date (or today).
function nextDay(fromIso: string | null, days: number): string {
  const base = fromIso ? new Date(fromIso) : new Date();
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}
