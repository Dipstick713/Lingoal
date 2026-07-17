"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { SkillNode } from "@/lib/types";
import { CheckIcon, CrownIcon, LockIcon, StarIcon } from "./Icons";
import { ProgressRing } from "./ProgressRing";

const STYLES: Record<
  string,
  { face: string; lip: string; ring: string }
> = {
  locked: { face: "#e5e5e5", lip: "#c8c8c8", ring: "var(--border)" },
  available: { face: "#58cc02", lip: "#58a700", ring: "var(--color-bee)" },
  started: { face: "#58cc02", lip: "#58a700", ring: "var(--color-bee)" },
  completed: { face: "#ffc800", lip: "#e6a800", ring: "var(--color-bee)" },
  legendary: { face: "#ce82ff", lip: "#a560e8", ring: "var(--color-beetle)" },
};

export function PathNode({
  skill,
  isCurrent,
  offset,
}: {
  skill: SkillNode;
  isCurrent: boolean;
  offset: number; // horizontal zig-zag in px
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const s = STYLES[skill.state] ?? STYLES.locked;
  const locked = skill.state === "locked";
  const done = skill.state === "completed" || skill.state === "legendary";

  const nextLesson =
    skill.lessons.find((l) => !l.completed) ?? skill.lessons[0];

  const start = () => {
    if (locked || !nextLesson) return;
    router.push(`/lesson/${nextLesson.id}`);
  };

  const showStart = isCurrent && !done;

  return (
    <div
      className={`relative flex flex-col items-center ${showStart ? "pt-10" : ""} ${
        open ? "z-40" : "z-0"
      }`}
      style={{ transform: `translateX(${offset}px)` }}
    >
      {showStart && (
        <motion.div
          initial={{ y: 0 }}
          animate={{ y: [0, -5, 0] }}
          transition={{ repeat: Infinity, duration: 1.4 }}
          className="absolute top-0 z-10 rounded-xl border-2 border-themed bg-surface px-3 py-1 text-xs font-black uppercase text-feather shadow"
        >
          Start
          <div className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-themed bg-surface" />
        </motion.div>
      )}

      <motion.button
        onClick={() => (locked ? null : setOpen((o) => !o))}
        disabled={locked}
        aria-label={skill.title}
        className="group relative"
        whileHover={locked ? {} : { scale: 1.06 }}
        whileTap={locked ? {} : { scale: 0.94 }}
      >
        <ProgressRing
          progress={done ? 1 : skill.max_crowns ? skill.crowns / skill.max_crowns : 0}
          size={88}
          color={s.ring}
        >
          <span
            className="flex h-[62px] w-[62px] items-center justify-center rounded-full text-3xl transition-transform group-active:translate-y-[3px]"
            style={{ background: s.face, boxShadow: `0 5px 0 0 ${s.lip}` }}
          >
            {locked ? (
              <LockIcon className="h-7 w-7 text-white/80" />
            ) : done ? (
              <CheckIcon className="h-8 w-8 text-white" />
            ) : (
              <span>{skill.icon}</span>
            )}
          </span>
        </ProgressRing>
      </motion.button>

      {/* Crown count badge for finished skills */}
      {done && (
        <div className="mt-1 flex items-center gap-1 text-xs font-black text-bee">
          <CrownIcon className="h-4 w-4" />
          {skill.crowns}
        </div>
      )}

      <AnimatePresence>
        {open && !locked && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`absolute z-20 w-60 rounded-2xl p-4 text-white shadow-xl ${showStart ? "top-37.5" : "top-26"}`}
              style={{ background: STYLES[skill.state].face }}
            >
              <div className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45"
                style={{ background: STYLES[skill.state].face }} />
              <h3 className="text-lg font-black">{skill.title}</h3>
              <p className="mb-3 text-sm font-bold opacity-90">
                {done
                  ? `Skill complete · ${skill.crowns} crowns`
                  : `Lesson ${skill.completed_lessons + 1} of ${skill.total_lessons}`}
              </p>
              <button
                onClick={start}
                className="w-full rounded-xl bg-white px-4 py-2.5 text-sm font-black uppercase tracking-wide"
                style={{ color: STYLES[skill.state].lip }}
              >
                {done ? "Practice +5 XP" : "Start"}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export function LegendaryBadge() {
  return <StarIcon className="h-5 w-5 text-beetle" />;
}
