"use client";

import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { BoltIcon, CheckIcon, FlameIcon } from "@/components/Icons";
import { CountUp } from "@/components/CountUp";
import { Mascot } from "@/components/Mascot";
import { celebrate } from "@/lib/confetti";
import type { CompleteResponse } from "@/lib/types";

// Celebratory lesson-complete screen with the earned stats and any new
// achievements unlocked during the lesson.
export function LessonComplete({
  result,
  accuracy,
}: {
  result: CompleteResponse;
  accuracy: number;
}) {
  const router = useRouter();

  useEffect(() => {
    celebrate();
  }, []);

  const stats = [
    {
      label: "Total XP",
      value: <CountUp value={result.reward.xp_earned} prefix="+" />,
      color: "var(--color-bee)",
      icon: <BoltIcon className="h-6 w-6" />,
    },
    {
      label: "Streak",
      value: result.user.streak_count,
      color: "var(--color-fox)",
      icon: <FlameIcon className="h-6 w-6" />,
    },
    {
      label: "Accuracy",
      value: `${accuracy}%`,
      color: "var(--color-macaw)",
      icon: <CheckIcon className="h-6 w-6" />,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-lg text-center"
      >
        <Mascot className="mx-auto h-28 w-28" mood="cheer" />
        <h1 className="mb-1 mt-2 text-3xl font-black text-bee">Lesson complete!</h1>
        <p className="mb-6 font-bold text-muted-c">
          {result.reward.skill_completed
            ? "You finished the whole skill! 👑"
            : "Great work — keep the streak alive."}
        </p>

        <div className="mb-6 grid grid-cols-3 gap-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border-2 p-0.5"
              style={{ borderColor: s.color }}
            >
              <div
                className="rounded-t-xl py-1 text-xs font-black uppercase tracking-wide text-white"
                style={{ background: s.color }}
              >
                {s.label}
              </div>
              <div
                className="flex items-center justify-center gap-1 py-3 text-2xl font-black"
                style={{ color: s.color }}
              >
                {s.icon}
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {result.reward.new_achievements.length > 0 && (
          <div className="mb-6 rounded-2xl bg-surface-alt p-4">
            <p className="mb-2 text-sm font-black uppercase text-muted-c">
              New achievement{result.reward.new_achievements.length > 1 ? "s" : ""}!
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {result.reward.new_achievements.map((a) => (
                <div key={a.code} className="flex items-center gap-2 font-bold">
                  <span className="text-2xl">{a.icon}</span>
                  {a.title}
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={() => router.push("/")}
          className="duo-btn duo-btn-green w-full"
        >
          Continue
        </button>
      </motion.div>
    </div>
  );
}
