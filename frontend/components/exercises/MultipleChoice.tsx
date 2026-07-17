"use client";

import { speak } from "@/lib/tts";
import { SpeakerIcon } from "../Icons";
import type { ExerciseProps } from "./types";

export function MultipleChoice({ exercise, value, onChange, checked, result }: ExerciseProps) {
  const options = exercise.payload.options ?? [];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {options.map((opt) => {
        const selected = value === opt.text;
        let cls = "duo-choice flex items-center gap-3";
        if (checked && selected) {
          cls += result === "correct" ? " duo-choice-correct" : " duo-choice-wrong";
        } else if (selected) {
          cls += " duo-choice-selected";
        }
        if (checked) cls += " duo-choice-disabled";

        return (
          <button
            key={opt.id}
            className={cls}
            onClick={() => {
              onChange(opt.text);
              if (opt.text) speak(opt.text);
            }}
          >
            {opt.emoji && <span className="text-3xl">{opt.emoji}</span>}
            <span className="flex-1">{opt.text}</span>
            <span
              role="button"
              onClick={(e) => {
                e.stopPropagation();
                speak(opt.text);
              }}
              className="text-macaw"
              aria-label="Play audio"
            >
              <SpeakerIcon className="h-5 w-5" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
