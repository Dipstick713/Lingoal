"use client";

import { BoltIcon } from "@/components/Icons";
import { useLeaderboard } from "@/lib/queries";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function LeaderboardPage() {
  const { data, isLoading } = useLeaderboard();

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 text-center">
        <div className="text-6xl">🏆</div>
        <h1 className="text-3xl font-black text-bee">{data?.league ?? "Leaderboard"}</h1>
        <p className="font-bold text-muted-c">Top learners this week</p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-surface-alt" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {data?.entries.map((e) => (
            <div
              key={e.user_id}
              className={`flex items-center gap-4 rounded-2xl border-2 p-3 ${
                e.is_current_user
                  ? "border-feather bg-feather/10"
                  : "border-themed"
              }`}
            >
              <div className="w-8 text-center text-xl font-black text-muted-c">
                {MEDALS[e.rank - 1] ?? e.rank}
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-alt text-2xl">
                {e.avatar}
              </div>
              <div className="flex-1 font-black">
                {e.display_name}
                {e.is_current_user && (
                  <span className="ml-2 rounded-full bg-feather px-2 py-0.5 text-xs uppercase text-white">
                    You
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 font-black text-bee">
                <BoltIcon className="h-5 w-5" />
                {e.weekly_xp} XP
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
