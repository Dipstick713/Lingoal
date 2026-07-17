"use client";

import { motion } from "framer-motion";
import { useEffect } from "react";

import { playTap } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import type { ExerciseProps } from "./types";

export function MultipleChoice({ exercise, value, onChange, checked, result }: ExerciseProps) {
  const options = exercise.payload.options ?? [];

  // Selecting an option taps and speaks it — hearing the word is the audio here
  // (a nested speaker button inside the choice would be invalid HTML).
  const select = (text: string) => {
    onChange(text);
    playTap();
    speak(text);
  };

  // Number-key selection (1–9), Duolingo-style.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (checked) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= options.length) select(options[n - 1].text);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, options]);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {options.map((opt, i) => {
        const selected = value === opt.text;
        let cls = "duo-choice flex items-center gap-3";
        if (checked && selected) {
          cls += result === "correct" ? " duo-choice-correct" : " duo-choice-wrong";
        } else if (selected) {
          cls += " duo-choice-selected";
        }
        if (checked) cls += " duo-choice-disabled";

        return (
          <motion.button
            key={opt.id}
            className={cls}
            onClick={() => select(opt.text)}
            whileHover={checked ? {} : { scale: 1.02 }}
            whileTap={checked ? {} : { scale: 0.98 }}
          >
            <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 border-themed text-xs font-black text-muted-c sm:flex">
              {i + 1}
            </span>
            {opt.emoji && <span className="text-3xl">{opt.emoji}</span>}
            <span className="flex-1">{opt.text}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
