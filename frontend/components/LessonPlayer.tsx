"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { FeedbackBar } from "./FeedbackBar";
import { HeartIcon } from "./Icons";
import { LessonComplete } from "./modals/LessonComplete";
import { OutOfHearts } from "./modals/OutOfHearts";
import { FillBlank } from "./exercises/FillBlank";
import { Match } from "./exercises/Match";
import { MultipleChoice } from "./exercises/MultipleChoice";
import { Translate } from "./exercises/Translate";
import { TypeAnswer } from "./exercises/TypeAnswer";
import { canCheck, toAnswerPayload, type ExerciseValue } from "./exercises/types";
import { useCheckAnswer, useCompleteLesson } from "@/lib/queries";
import { playComplete, playCorrect, playWrong } from "@/lib/sfx";
import type { CheckResponse, CompleteResponse, Exercise, Lesson } from "@/lib/types";

function renderExercise(ex: Exercise, props: Parameters<typeof MultipleChoice>[0]) {
  switch (ex.type) {
    case "multiple_choice":
      return <MultipleChoice {...props} />;
    case "translate":
      return <Translate {...props} />;
    case "match":
      return <Match {...props} />;
    case "fill_blank":
      return <FillBlank {...props} />;
    case "type_answer":
    case "listen":
      return <TypeAnswer {...props} />;
    default:
      return null;
  }
}

export function LessonPlayer({ lesson, initialHearts }: { lesson: Lesson; initialHearts: number }) {
  const router = useRouter();
  const check = useCheckAnswer();
  const complete = useCompleteLesson();

  const originalTotal = lesson.exercises.length;

  // A growing queue: wrong answers get re-queued at the end (like Duolingo).
  const [queue, setQueue] = useState<Exercise[]>(lesson.exercises);
  const [cursor, setCursor] = useState(0);
  const [solved, setSolved] = useState<Set<number>>(new Set());
  const [wrongIds, setWrongIds] = useState<Set<number>>(new Set());

  const [value, setValue] = useState<ExerciseValue>(null);
  const [phase, setPhase] = useState<"answering" | "checked">("answering");
  const [result, setResult] = useState<CheckResponse | null>(null);

  const [hearts, setHearts] = useState(initialHearts);
  const [showOutOfHearts, setShowOutOfHearts] = useState(false);
  const [finished, setFinished] = useState<CompleteResponse | null>(null);

  const current = queue[cursor];
  const progress = solved.size / originalTotal;

  const accuracy = useMemo(
    () => Math.round((100 * (originalTotal - wrongIds.size)) / Math.max(1, originalTotal)),
    [wrongIds, originalTotal]
  );

  const submit = async () => {
    if (!canCheck(current, value)) return;
    try {
      const res = await check.mutateAsync({
        exerciseId: current.id,
        answer: toAnswerPayload(current, value),
      });
      setResult(res);
      setHearts(res.hearts);
      setPhase("checked");
      if (res.correct) {
        playCorrect();
      } else {
        playWrong();
        setWrongIds((w) => new Set(w).add(current.id));
      }
    } catch {
      // 409 when already out of hearts
      setShowOutOfHearts(true);
    }
  };

  const advance = async () => {
    const wasCorrect = result?.correct;
    // Reset the per-exercise UI state first.
    setValue(null);
    setPhase("answering");
    setResult(null);

    if (wasCorrect) {
      const nextSolved = new Set(solved).add(current.id);
      if (nextSolved.size >= originalTotal) {
        const done = await complete.mutateAsync({
          lessonId: lesson.id,
          correct: originalTotal - wrongIds.size,
          total: originalTotal,
        });
        playComplete();
        setFinished(done);
        return;
      }
      setSolved(nextSolved);
      setCursor((c) => c + 1);
    } else {
      // Out of hearts? Pause here until they refill or quit.
      if (hearts <= 0) {
        setShowOutOfHearts(true);
        return;
      }
      // Re-queue the missed exercise and move on.
      setQueue((q) => [...q, current]);
      setCursor((c) => c + 1);
    }
  };

  // Enter checks the answer, then advances — keyboard-first like Duolingo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || showOutOfHearts || finished) return;
      e.preventDefault();
      if (phase === "answering") {
        if (canCheck(current, value)) submit();
      } else {
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, value, result, showOutOfHearts, current, hearts, finished]);

  // Rendered after all hooks so hook order stays stable.
  if (finished) return <LessonComplete result={finished} accuracy={accuracy} />;

  const exerciseProps = {
    exercise: current,
    value,
    onChange: setValue,
    checked: phase === "checked",
    result: (result ? (result.correct ? "correct" : "wrong") : null) as
      | "correct"
      | "wrong"
      | null,
    correctAnswer: result?.correct_answer,
  };

  const displayAnswer =
    typeof result?.correct_answer === "string" ? result.correct_answer : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      {/* Header: close + progress bar + hearts */}
      <div className="mx-auto flex w-full max-w-3xl items-center gap-4 px-4 py-4">
        <button
          onClick={() => router.push("/")}
          aria-label="Quit lesson"
          className="text-2xl font-black text-hare hover:text-wolf"
        >
          ✕
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-surface-alt">
          <div
            className="h-full rounded-full bg-feather transition-all duration-500"
            style={{ width: `${Math.max(4, progress * 100)}%` }}
          />
        </div>
        <div className="flex items-center gap-1 font-black text-cardinal">
          <HeartIcon className="h-6 w-6" />
          {hearts}
        </div>
      </div>

      {/* Exercise body */}
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <h1 className="mb-6 text-2xl font-black">{current.prompt}</h1>
        <div key={current.id}>{renderExercise(current, exerciseProps)}</div>
      </div>

      {/* Footer: Check button (hidden while feedback bar is showing) */}
      {phase === "answering" && (
        <div className="sticky bottom-0 border-t-2 border-themed bg-surface">
          <div className="mx-auto flex max-w-3xl justify-end px-4 py-4">
            <button
              onClick={submit}
              disabled={!canCheck(current, value) || check.isPending}
              className="duo-btn duo-btn-green w-full sm:w-48"
            >
              Check
            </button>
          </div>
        </div>
      )}

      {phase === "checked" && result && (
        <FeedbackBar
          result={result.correct ? "correct" : "wrong"}
          correctAnswer={displayAnswer}
          onContinue={advance}
        />
      )}

      {showOutOfHearts && (
        <OutOfHearts
          onRefill={() => {
            setHearts(5);
            setShowOutOfHearts(false);
            setPhase("answering");
            setValue(null);
            setResult(null);
          }}
        />
      )}
    </div>
  );
}
