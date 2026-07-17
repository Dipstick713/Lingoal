import type { Exercise } from "@/lib/types";

// Every exercise renderer is a controlled component sharing this contract.
export interface ExerciseProps {
  exercise: Exercise;
  value: ExerciseValue;
  onChange: (v: ExerciseValue) => void;
  checked: boolean; // input locks once the answer is submitted
  result: "correct" | "wrong" | null;
  correctAnswer: unknown; // display answer returned by the server when wrong
}

// Answer value differs per exercise type; kept as a small union.
export type ExerciseValue = string | string[] | Record<string, string> | null;

/** Whether the current value is complete enough to submit. */
export function canCheck(ex: Exercise, value: ExerciseValue): boolean {
  switch (ex.type) {
    case "translate":
      return Array.isArray(value) && value.length > 0;
    case "match":
      return (
        !!value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.keys(value).length === (ex.payload.left?.length ?? 0)
      );
    default:
      return typeof value === "string" && value.trim().length > 0;
  }
}

/** Convert the local value into the JSON body the /check endpoint expects. */
export function toAnswerPayload(ex: Exercise, value: ExerciseValue): unknown {
  if (ex.type === "translate" && Array.isArray(value)) {
    return { text: value.join(" ") };
  }
  if (ex.type === "match" && value && typeof value === "object") {
    return { matches: value };
  }
  return { text: typeof value === "string" ? value : "" };
}
