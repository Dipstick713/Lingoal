"use client";

import { motion } from "framer-motion";

import { CheckIcon } from "./Icons";

// The signature Duolingo bottom feedback bar: green on correct, red on wrong,
// with the correct answer and a Continue button.
export function FeedbackBar({
  result,
  correctAnswer,
  onContinue,
}: {
  result: "correct" | "wrong";
  correctAnswer?: string;
  onContinue: () => void;
}) {
  const correct = result === "correct";
  return (
    <motion.div
      initial={{ y: 120 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed inset-x-0 bottom-0 z-40"
      style={{
        background: correct
          ? "color-mix(in srgb, var(--color-feather) 18%, var(--surface))"
          : "color-mix(in srgb, var(--color-cardinal) 18%, var(--surface))",
      }}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-full"
            style={{ background: correct ? "var(--color-feather)" : "var(--color-cardinal)" }}
          >
            {correct ? (
              <CheckIcon className="h-6 w-6 text-white" />
            ) : (
              <span className="text-2xl font-black text-white">✕</span>
            )}
          </span>
          <div style={{ color: correct ? "var(--color-feather-dark)" : "var(--color-cardinal-dark)" }}>
            <p className="text-lg font-black">{correct ? "Nicely done!" : "Correct answer:"}</p>
            {!correct && correctAnswer && (
              <p className="font-bold">{correctAnswer}</p>
            )}
          </div>
        </div>
        <button
          onClick={onContinue}
          className={`duo-btn ${correct ? "duo-btn-green" : "duo-btn-red"} w-full sm:w-auto`}
        >
          Continue
        </button>
      </div>
    </motion.div>
  );
}
