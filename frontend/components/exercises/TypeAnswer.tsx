"use client";

import { useEffect } from "react";

import { speak } from "@/lib/tts";
import { SpeakerButton } from "../SpeakerButton";
import type { ExerciseProps } from "./types";

// Type-the-answer, and the audio "listen & type" variant. For `listen` the
// source is spoken (never shown) with a big play button to replay it.
export function TypeAnswer({ exercise, value, onChange, checked, result }: ExerciseProps) {
  const isListen = exercise.type === "listen";
  const tts = exercise.payload.tts ?? "";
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
        <SpeakerButton text={tts} variant="block" />
      ) : (
        source && (
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-macaw/15 p-2">
              <SpeakerButton text={source} lang="en-US" />
            </div>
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
