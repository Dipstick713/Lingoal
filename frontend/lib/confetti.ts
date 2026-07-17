// Celebratory confetti burst for lesson-complete / achievement moments.
import confetti from "canvas-confetti";

const DUO_COLORS = ["#58cc02", "#1cb0f6", "#ffc800", "#ff9600", "#ce82ff"];

export function celebrate() {
  confetti({
    particleCount: 120,
    spread: 90,
    origin: { y: 0.6 },
    colors: DUO_COLORS,
  });
  setTimeout(
    () =>
      confetti({
        particleCount: 60,
        angle: 60,
        spread: 70,
        origin: { x: 0 },
        colors: DUO_COLORS,
      }),
    150
  );
  setTimeout(
    () =>
      confetti({
        particleCount: 60,
        angle: 120,
        spread: 70,
        origin: { x: 1 },
        colors: DUO_COLORS,
      }),
    150
  );
}
