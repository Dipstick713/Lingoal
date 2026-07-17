"use client";

import { useEffect } from "react";

import { speak } from "@/lib/tts";
import { SpeakerIcon } from "../Icons";
import type { ExerciseProps } from "./types";

// Type-the-answer, and the audio "listen & type" variant. When the exercise is
// a `listen` type, the source is spoken (never shown) and a big play button
// re-plays it.
export function TypeAnswer({ exercise, value, onChange, checked, result }: ExerciseProps) {
  const isListen = exercise.type === "listen";
  const tts = exercise.payload.tts;
  const source = exercise.payload.source;
  const text = typeof value === "string" ? value : "";

  // Auto-play the audio once when a listen exercise appears.
  useEffect(() => {
    if (isListen && tts) speak(tts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ring =
    checked && result === "correct"
      ? "border-feather"
      : checked && result === "wrong"
        ? "border-cardinal"
        : "focus:border-macaw border-themed";

  return (
    <div className="flex flex-col gap-6">
      {isListen ? (
        <button
          onClick={() => tts && speak(tts)}
          className="duo-btn duo-btn-blue w-fit px-8 py-6"
          aria-label="Play audio"
        >
          <SpeakerIcon className="h-8 w-8" />
        </button>
      ) : (
        source && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => speak(source, "en-US")}
              className="rounded-full bg-macaw/15 p-2 text-macaw"
              aria-label="Play sentence"
            >
              <SpeakerIcon className="h-6 w-6" />
            </button>
            <p className="text-xl font-bold">{source}</p>
          </div>
        )
      )}

      <textarea
        autoFocus
        disabled={checked}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        placeholder={isListen ? "Type what you hear" : "Type your answer in Spanish"}
        rows={3}
        className={`w-full resize-none rounded-2xl border-2 bg-surface-alt px-4 py-3 text-lg font-bold outline-none ${ring}`}
      />
    </div>
  );
}
