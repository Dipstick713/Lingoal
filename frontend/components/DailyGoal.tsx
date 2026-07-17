"use client";

import { useMe } from "@/lib/queries";
import { BoltIcon } from "./Icons";
import { ProgressRing } from "./ProgressRing";

export function DailyGoal() {
  const { data: me } = useMe();
  if (!me) return null;

  const progress = me.daily_goal_xp ? me.today_xp / me.daily_goal_xp : 0;
  const met = me.today_xp >= me.daily_goal_xp;

  return (
    <div className="card">
      <h3 className="mb-3 font-black">Daily goal</h3>
      <div className="flex items-center gap-4">
        <ProgressRing progress={progress} size={72} color="var(--color-bee)">
          <BoltIcon className="h-7 w-7 text-bee" />
        </ProgressRing>
        <div>
          <p className="text-lg font-black">
            {me.today_xp} / {me.daily_goal_xp} XP
          </p>
          <p className="text-sm font-bold text-muted-c">
            {met ? "🎉 Goal reached today!" : "Keep going, you've got this!"}
          </p>
        </div>
      </div>
    </div>
  );
}
