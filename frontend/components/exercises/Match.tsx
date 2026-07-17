"use client";

import { useEffect, useState } from "react";

import { playTap } from "@/lib/sfx";
import { speak } from "@/lib/tts";
import type { ExerciseProps } from "./types";

// Match pairs: tap a word on the left, then its partner on the right, to link
// them. The pairing is neutral (no answer leaked); the server validates the
// full mapping on Check. Re-tapping a linked tile unlinks it.
export function Match({ exercise, onChange, checked, result }: ExerciseProps) {
  const left = exercise.payload.left ?? [];
  const right = exercise.payload.right ?? [];

  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [pendingLeft, setPendingLeft] = useState<string | null>(null);

  useEffect(() => {
    onChange(pairs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pairs]);

  const linkedLefts = new Set(Object.keys(pairs));
  const linkedRights = new Set(Object.values(pairs));

  const tapLeft = (word: string) => {
    if (checked) return;
    playTap();
    if (linkedLefts.has(word)) {
      // unlink
      setPairs((p) => {
        const next = { ...p };
        delete next[word];
        return next;
      });
      return;
    }
    setPendingLeft((cur) => (cur === word ? null : word));
  };

  const tapRight = (word: string) => {
    if (checked) return;
    speak(word);
    if (linkedRights.has(word)) {
      const leftKey = Object.keys(pairs).find((k) => pairs[k] === word);
      if (leftKey) setPairs((p) => {
        const next = { ...p };
        delete next[leftKey];
        return next;
      });
      return;
    }
    if (pendingLeft) {
      setPairs((p) => ({ ...p, [pendingLeft]: word }));
      setPendingLeft(null);
    }
  };

  const tileClass = (
    word: string,
    side: "l" | "r",
    linked: boolean,
    pending: boolean
  ) => {
    let cls = "duo-choice text-center";
    if (checked && linked) {
      cls += result === "correct" ? " duo-choice-correct" : " duo-choice-wrong";
    } else if (pending || linked) {
      cls += " duo-choice-selected";
    }
    return cls;
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="flex flex-col gap-3">
        {left.map((w) => (
          <button
            key={w}
            onClick={() => tapLeft(w)}
            className={tileClass(w, "l", linkedLefts.has(w), pendingLeft === w)}
          >
            {w}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {right.map((w) => (
          <button
            key={w}
            onClick={() => tapRight(w)}
            className={tileClass(w, "r", linkedRights.has(w), false)}
          >
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}
