// A friendly owl mascot (Duo-style flourish). Original SVG art built from
// simple shapes — evokes Duolingo's mascot without copying its assets.

export function Mascot({
  className = "w-24 h-24",
  mood = "happy",
}: {
  className?: string;
  mood?: "happy" | "sad" | "cheer";
}) {
  const eyeY = mood === "sad" ? 30 : 28;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {/* body */}
      <ellipse cx="50" cy="58" rx="34" ry="32" fill="#58cc02" />
      <ellipse cx="50" cy="64" rx="24" ry="22" fill="#89e219" />
      {/* ear tufts */}
      <path d="M24 30c-4-8-2-16 2-18 3 4 5 10 4 18z" fill="#58cc02" />
      <path d="M76 30c4-8 2-16-2-18-3 4-5 10-4 18z" fill="#58cc02" />
      {/* eyes */}
      <circle cx="38" cy={eyeY} r="13" fill="#fff" />
      <circle cx="62" cy={eyeY} r="13" fill="#fff" />
      <circle cx={mood === "cheer" ? 40 : 38} cy={eyeY} r="6" fill="#4b4b4b" />
      <circle cx={mood === "cheer" ? 60 : 62} cy={eyeY} r="6" fill="#4b4b4b" />
      <circle cx="40" cy={eyeY - 2} r="2" fill="#fff" />
      <circle cx="64" cy={eyeY - 2} r="2" fill="#fff" />
      {/* beak */}
      <path d="M50 40l-8 8h16l-8-8z" fill="#ffc800" />
      <path d="M42 48l8 6 8-6H42z" fill="#ff9600" />
      {/* feet */}
      <path d="M40 88l-4 6M46 90v6M54 90v6M60 88l4 6" stroke="#ff9600" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
