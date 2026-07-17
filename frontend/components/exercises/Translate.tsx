"use client";

import { useEffect, useState } from "react";

import { speak } from "@/lib/tts";
import { SpeakerIcon } from "../Icons";
import type { ExerciseProps } from "./types";

// Tap-the-words / word-bank translation. Tokens tapped from the bank fill the
// answer line (in order); tapping a placed token returns it to the bank.
// Selection is tracked by token index so duplicate words work correctly.
export function Translate({ exercise, onChange, checked, result }: ExerciseProps) {
  const tokens = exercise.payload.tokens ?? [];
  const [picked, setPicked] = useState<number[]>([]);

  useEffect(() => {
    onChange(picked.map((i) => tokens[i]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  const used = new Set(picked);

  const place = (i: number) => {
    if (checked) return;
    setPicked((p) => [...p, i]);
    speak(tokens[i]);
  };
  const remove = (slot: number) => {
    if (checked) return;
    setPicked((p) => p.filter((_, idx) => idx !== slot));
  };

  const lineColor =
    checked && result === "correct"
      ? "border-feather"
      : checked && result === "wrong"
        ? "border-cardinal"
        : "border-themed";

  return (
    <div className="flex flex-col gap-6">
      {exercise.payload.source && (
        <div className="flex items-center gap-3">
          <button
            onClick={() => speak(exercise.payload.source!, "en-US")}
            className="rounded-full bg-macaw/15 p-2 text-macaw"
            aria-label="Play sentence"
          >
            <SpeakerIcon className="h-6 w-6" />
          </button>
          <p className="text-xl font-bold">{exercise.payload.source}</p>
        </div>
      )}

      {/* Answer line */}
      <div className={`flex min-h-[60px] flex-wrap items-center gap-2 border-b-2 ${lineColor} pb-3`}>
        {picked.map((tokenIdx, slot) => (
          <button
            key={slot}
            onClick={() => remove(slot)}
            className="duo-choice px-3 py-2"
          >
            {tokens[tokenIdx]}
          </button>
        ))}
      </div>

      {/* Word bank */}
      <div className="flex flex-wrap gap-2">
        {tokens.map((tok, i) => (
          <button
            key={i}
            onClick={() => place(i)}
            disabled={used.has(i)}
            className={`duo-choice px-3 py-2 ${used.has(i) ? "opacity-30" : ""}`}
          >
            {tok}
          </button>
        ))}
      </div>
    </div>
  );
}
