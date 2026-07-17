"use client";

import type { ExerciseProps } from "./types";

// Fill in the blank. If the payload provides options, the learner taps a word;
// otherwise they type the missing word. The sentence uses "___" as the slot.
export function FillBlank({ exercise, value, onChange, checked, result }: ExerciseProps) {
  const options = exercise.payload.options ?? [];
  const sentence = exercise.payload.sentence ?? "";
  const [before, after] = sentence.split("___");
  const selected = typeof value === "string" ? value : "";

  return (
    <div className="flex flex-col gap-6">
      <p className="text-2xl font-bold leading-relaxed">
        {before}
        <span className="mx-1 inline-block min-w-[80px] border-b-2 border-dashed border-macaw text-center font-black text-macaw">
          {selected || " "}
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
              <button key={opt.id} className={cls} onClick={() => onChange(opt.text)}>
                {opt.text}
              </button>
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
