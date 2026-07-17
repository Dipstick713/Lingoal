"use client";

import { motion } from "framer-motion";
import { useEffect } from "react";

import { playTap } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import type { ExerciseProps } from "./types";

// Fill in the blank. With options the learner taps (or presses 1–9) a word;
// otherwise they type it. The sentence uses "___" as the slot.
export function FillBlank({ exercise, value, onChange, checked, result }: ExerciseProps) {
  const options = exercise.payload.options ?? [];
  const sentence = exercise.payload.sentence ?? "";
  const [before, after] = sentence.split("___");
  const selected = typeof value === "string" ? value : "";

  const pick = (text: string) => {
    onChange(text);
    playTap();
    speak(text);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (checked || !options.length) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= options.length) pick(options[n - 1].text);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, options]);

  return (
    <div className="flex flex-col gap-6">
      <p className="text-2xl font-bold leading-relaxed">
        {before}
        <span className="mx-1 inline-block min-w-20 border-b-2 border-dashed border-macaw text-center font-black text-macaw">
          {selected || " "}
        </span>
        {after}
      </p>

      {options.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {options.map((opt) => {
            const isSel = selected === opt.text;
            let cls = "duo-choice px-4 py-3";
            if (checked && isSel)
              cls += result === "correct" ? " duo-choice-correct" : " duo-choice-wrong";
            else if (isSel) cls += " duo-choice-selected";
            if (checked) cls += " duo-choice-disabled";
            return (
              <motion.button
                key={opt.id}
                className={cls}
                onClick={() => pick(opt.text)}
                whileHover={checked ? {} : { scale: 1.04 }}
                whileTap={checked ? {} : { scale: 0.96 }}
              >
                {opt.text}
              </motion.button>
            );
          })}
        </div>
      ) : (
        <input
          autoFocus
          disabled={checked}
          value={selected}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Type the missing word"
          className="w-full rounded-2xl border-2 border-themed bg-surface-alt px-4 py-3 text-lg font-bold outline-none focus:border-macaw"
        />
      )}
    </div>
  );
}
